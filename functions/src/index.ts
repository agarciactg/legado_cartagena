/**
 * Función HTTP "eva": recibe el historial del chat desde la app y responde en streaming.
 *
 * Backend activo (en orden de prioridad):
 *   1. Chatbase — si CHATBASE_BOT_ID, CHATBASE_ORIGIN y CHATBASE_REFERER están en functions/.env.
 *   2. Claude  — si ANTHROPIC_API_KEY está configurado como secreto de Firebase.
 *
 * Las credenciales viven SOLO aquí (servidor), nunca en el frontend.
 * En local, el emulador lee secrets de functions/.secret.local y env vars de functions/.env.
 */
import Anthropic from '@anthropic-ai/sdk';
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { logger } from 'firebase-functions';
import { PROMPT_EVA } from './prompt.js';
import { crearLimitador, linea, origenPermitido, validarPeticion, type CodigoError } from './protocolo.js';
import { leerConfigChatbase, consultarChatbase } from './chatbase.js';

const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');

const MODELO = 'claude-opus-5-5';
const permitir = crearLimitador();

function crearCliente(): Anthropic | null {
  try {
    const clave = ANTHROPIC_API_KEY.value();
    return clave ? new Anthropic({ apiKey: clave }) : new Anthropic();
  } catch {
    return null;
  }
}

function codigoDeError(error: unknown): CodigoError {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return 'no-configurada';
  if (error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError) return 'ocupada';
  if (error instanceof Anthropic.CredentialsError) return 'no-configurada';
  return 'servidor';
}

export const eva = onRequest(
  {
    region: 'us-central1',
    secrets: [ANTHROPIC_API_KEY],
    timeoutSeconds: 120,
    memory: '256MiB',
    maxInstances: 5,
    concurrency: 40,
  },
  async (req, res) => {
    // ── CORS ──────────────────────────────────────────────────────────────────
    const origen = req.get('origin');
    if (origenPermitido(origen, process.env.EVA_ORIGENES)) {
      res.set('Access-Control-Allow-Origin', origen!);
      res.set('Vary', 'Origin');
      res.set('Access-Control-Allow-Methods', 'POST');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      res.set('Access-Control-Max-Age', '3600');
    } else {
      res.status(403).json({ codigo: 'origen' satisfies CodigoError });
      return;
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    if (req.method !== 'POST') {
      res.status(405).json({ codigo: 'metodo' satisfies CodigoError });
      return;
    }

    // ── Límite de frecuencia ──────────────────────────────────────────────────
    const ip = String(req.get('x-forwarded-for') ?? req.ip ?? 'desconocida').split(',')[0].trim();
    if (!permitir(ip)) {
      res.status(429).json({ codigo: 'limite' satisfies CodigoError });
      return;
    }

    // ── Validación del historial ──────────────────────────────────────────────
    const peticion = validarPeticion(req.body);
    if (!peticion.ok) {
      res.status(400).json({ codigo: 'peticion-invalida' satisfies CodigoError });
      return;
    }

    // ── Cabeceras de respuesta streaming (compartidas por ambos backends) ─────
    let iniciado = false;
    const iniciar = () => {
      if (iniciado) return;
      iniciado = true;
      res.status(200);
      res.set('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.set('Cache-Control', 'no-store');
      res.set('X-Content-Type-Options', 'nosniff');
    };

    // ── Backend 1: Chatbase ───────────────────────────────────────────────────
    const configChatbase = leerConfigChatbase();
    if (configChatbase) {
      const controller = new AbortController();
      res.on('close', () => { if (!res.writableFinished) controller.abort(); });

      const conversationId = peticion.sessionId ?? crypto.randomUUID();
      const gen = consultarChatbase(configChatbase, peticion.mensajes, conversationId, fetch, controller.signal);

      try {
        while (true) {
          const paso = await gen.next();
          if (paso.done) {
            iniciar();
            const codigoFin = paso.value as CodigoError | null;
            if (codigoFin) {
              res.end(linea({ tipo: 'error', codigo: codigoFin }));
            } else {
              res.end(linea({ tipo: 'fin', cortado: false }));
            }
            break;
          }
          iniciar();
          res.write(linea({ tipo: 'texto', texto: paso.value as string }));
        }
      } catch (error) {
        const codigo: CodigoError = 'servidor';
        logger.error('Eva/Chatbase: error inesperado en el streaming', {
          tipo: error instanceof Error ? error.name : typeof error,
        });
        if (iniciado) {
          res.end(linea({ tipo: 'error', codigo }));
        } else {
          res.status(502).json({ codigo });
        }
      }
      return;
    }

    // ── Backend 2: Claude (fallback) ──────────────────────────────────────────
    const cliente = crearCliente();
    if (!cliente) {
      res.status(503).json({ codigo: 'no-configurada' satisfies CodigoError });
      return;
    }

    const stream = cliente.beta.messages.stream({
      model: MODELO,
      max_tokens: 2048,
      // Respuestas de chat: esfuerzo bajo (rápido y económico).
      output_config: { effort: 'low' },
      // Si el modelo declina por política, la API reintenta en el modelo de respaldo.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      // Instrucciones fijas marcadas para caché.
      system: [{ type: 'text', text: PROMPT_EVA, cache_control: { type: 'ephemeral' } }],
      messages: peticion.mensajes,
    });
    res.on('close', () => {
      if (!res.writableFinished) stream.abort();
    });

    try {
      for await (const evento of stream) {
        if (evento.type === 'content_block_delta' && evento.delta.type === 'text_delta') {
          iniciar();
          res.write(linea({ tipo: 'texto', texto: evento.delta.text }));
        }
      }
      const final = await stream.finalMessage();
      iniciar();
      if (final.stop_reason === 'refusal') {
        res.end(linea({ tipo: 'error', codigo: 'rechazo' }));
      } else {
        res.end(linea({ tipo: 'fin', cortado: final.stop_reason === 'max_tokens' }));
      }
    } catch (error) {
      if (error instanceof Anthropic.APIUserAbortError) return; // cliente cerró el chat
      const codigo = codigoDeError(error);
      // Solo se registra el tipo de error, nunca el contenido de la conversación.
      logger.error('Eva: error al consultar el modelo', {
        codigo,
        tipo: error instanceof Error ? error.name : typeof error,
        estado: error instanceof Anthropic.APIError ? error.status : undefined,
      });
      if (iniciado) {
        res.end(linea({ tipo: 'error', codigo }));
      } else {
        res.status(codigo === 'no-configurada' ? 503 : 502).json({ codigo });
      }
    }
  },
);
