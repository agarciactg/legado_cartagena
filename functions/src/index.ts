/**
 * Función HTTP "eva": recibe el historial del chat desde la app y responde en streaming con Claude.
 *
 * La clave de la API de Anthropic vive SOLO aquí (secreto de Firebase Functions ANTHROPIC_API_KEY),
 * nunca en el frontend. En local, el emulador la lee de functions/.secret.local; si no existe,
 * el SDK usa la credencial de `ant auth login` o la variable ANTHROPIC_API_KEY del entorno.
 */
import Anthropic from '@anthropic-ai/sdk';
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { logger } from 'firebase-functions';
import { PROMPT_EVA } from './prompt.js';
import { crearLimitador, linea, origenPermitido, validarPeticion, type CodigoError } from './protocolo.js';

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

    const ip = String(req.get('x-forwarded-for') ?? req.ip ?? 'desconocida').split(',')[0].trim();
    if (!permitir(ip)) {
      res.status(429).json({ codigo: 'limite' satisfies CodigoError });
      return;
    }

    const peticion = validarPeticion(req.body);
    if (!peticion.ok) {
      res.status(400).json({ codigo: 'peticion-invalida' satisfies CodigoError });
      return;
    }

    const cliente = crearCliente();
    if (!cliente) {
      res.status(503).json({ codigo: 'no-configurada' satisfies CodigoError });
      return;
    }

    const stream = cliente.beta.messages.stream({
      model: MODELO,
      max_tokens: 2048,
      // Respuestas de chat: esfuerzo bajo (rápido y económico). El razonamiento no se muestra al usuario.
      output_config: { effort: 'low' },
      // Si el modelo declina por política, la API reintenta en el modelo de respaldo dentro de la misma llamada.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      // Instrucciones fijas marcadas para caché (solo se cachean si superan el tamaño mínimo del modelo).
      system: [{ type: 'text', text: PROMPT_EVA, cache_control: { type: 'ephemeral' } }],
      messages: peticion.mensajes,
    });
    res.on('close', () => {
      if (!res.writableFinished) stream.abort();
    });

    let iniciado = false;
    const iniciar = () => {
      if (iniciado) return;
      iniciado = true;
      res.status(200);
      res.set('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.set('Cache-Control', 'no-store');
      res.set('X-Content-Type-Options', 'nosniff');
    };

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
      if (error instanceof Anthropic.APIUserAbortError) return; // el usuario cerró el chat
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
