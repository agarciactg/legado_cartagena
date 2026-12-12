/**
 * Servicio de Chatbase para la función Eva.
 *
 * Convierte el streaming SSE de Chatbase (eventos `text-delta`) al formato
 * NDJSON interno del protocolo de Eva.  Sin dependencias de Firebase: módulo
 * puro, testeable de forma aislada (chatbase.test.ts).
 *
 * Configuración (variables de entorno en functions/.env):
 *   CHATBASE_BOT_ID   — ID del bot en Chatbase (requerido para activar este backend).
 *   CHATBASE_ORIGIN   — Valor del header Origin que espera Chatbase.
 *   CHATBASE_REFERER  — Valor del header Referer que espera Chatbase.
 *   CHATBASE_URL      — URL base opcional (por defecto https://www.chatbase.co/api/chat/).
 */

import { type CodigoError, type MensajeClaude } from './protocolo.js';

// ---------------------------------------------------------------------------
// Configuración
// ---------------------------------------------------------------------------

export interface ChatbaseConfig {
  botId: string;
  origin: string;
  referer: string;
  baseUrl: string;
}

/**
 * Lee la configuración de Chatbase desde process.env.
 * Devuelve null si falta alguna variable obligatoria (el backend queda inactivo).
 */
export function leerConfigChatbase(): ChatbaseConfig | null {
  const botId = process.env.CHATBASE_BOT_ID?.trim();
  const origin = process.env.CHATBASE_ORIGIN?.trim();
  const referer = process.env.CHATBASE_REFERER?.trim();
  if (!botId || !origin || !referer) return null;
  return {
    botId,
    origin,
    referer,
    baseUrl: process.env.CHATBASE_URL?.trim() ?? 'https://www.chatbase.co/api/chat/',
  };
}

// ---------------------------------------------------------------------------
// Helpers internos
// ---------------------------------------------------------------------------

interface EventoTextoDelta {
  type: 'text-delta';
  delta: string;
}

function esTextoDelta(e: unknown): e is EventoTextoDelta {
  return (
    typeof e === 'object' &&
    e !== null &&
    (e as EventoTextoDelta).type === 'text-delta' &&
    typeof (e as EventoTextoDelta).delta === 'string'
  );
}

function parsearEventoSSE(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Generador principal
// ---------------------------------------------------------------------------

/**
 * Consulta el bot de Chatbase en modo streaming.
 *
 * Genera fragmentos de texto (`string`) a medida que llegan.
 * Al terminar devuelve `null` (éxito) o un `CodigoError` si falla.
 *
 * @param config          - Configuración del bot (usar leerConfigChatbase()).
 * @param mensajes        - Historial validado (MensajeClaude[], output de validarPeticion).
 * @param conversationId  - UUID estable por sesión (usar crypto.randomUUID()).
 * @param fetchFn         - Implementación de fetch; inyectable en tests.
 * @param signal          - AbortSignal opcional para cancelar la petición.
 */
export async function* consultarChatbase(
  config: ChatbaseConfig,
  mensajes: MensajeClaude[],
  conversationId: string,
  fetchFn: typeof fetch = fetch,
  signal?: AbortSignal,
): AsyncGenerator<string, CodigoError | null, unknown> {
  const ultimoMensaje = mensajes[mensajes.length - 1];

  const url = `${config.baseUrl}${config.botId}`;

  // Chatbase mantiene el historial en su servidor usando conversationId.
  // clientInitialMessages siempre vacío: pasar mensajes previos duplicaría el contexto
  // y Chatbase rechaza la petición con un error 4xx.
  const cuerpo = {
    user: { anon_user_id: conversationId },
    timezone: 'America/Bogota',
    chatbotId: config.botId,
    conversationId,
    message: ultimoMensaje.content,
    clientInitialMessages: [],
    channel: 'chat_widget',
    embedOrigin: config.referer,
  };

  let respuesta: Response;
  try {
    respuesta = await fetchFn(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Origin: config.origin,
        Referer: config.referer,
      },
      body: JSON.stringify(cuerpo),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null;
    console.error('Chatbase: error de red', { tipo: error instanceof Error ? error.name : typeof error });
    return 'servidor';
  }

  if (!respuesta.ok) {
    console.error('Chatbase: respuesta HTTP no exitosa', { estado: respuesta.status });
    if (respuesta.status === 401 || respuesta.status === 403) return 'no-configurada';
    if (respuesta.status === 429) return 'ocupada';
    return 'servidor';
  }

  if (!respuesta.body) return 'servidor';

  const decoder = new TextDecoder();
  const reader = respuesta.body.getReader();
  let buffer = '';

  try {
    while (true) {
      if (signal?.aborted) break;
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lineas = buffer.split('\n');
      buffer = lineas.pop() ?? '';

      for (const linea of lineas) {
        const recortada = linea.trim();
        if (!recortada.startsWith('data: ')) continue;
        const data = recortada.slice(6);
        if (data === '[DONE]') return null;

        const evento = parsearEventoSSE(data);
        if (esTextoDelta(evento)) {
          yield evento.delta;
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  return null;
}
