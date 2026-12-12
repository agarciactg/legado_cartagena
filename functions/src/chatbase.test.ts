import { describe, it, expect, vi } from 'vitest';
import { leerConfigChatbase, consultarChatbase, type ChatbaseConfig } from './chatbase.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const CONFIG: ChatbaseConfig = {
  botId: 'bot-test-123',
  origin: 'https://example.com',
  referer: 'https://example.com/page',
  baseUrl: 'https://www.chatbase.co/api/chat/',
};

const UN_MENSAJE = [{ role: 'user' as const, content: '¿Dónde queda el Getsemaní?' }];

/** Construye una Response SSE simulada sin tocar ningún servidor. */
function respuestaSSE(eventos: string[], estado = 200): Response {
  const texto = eventos.map((e) => `data: ${e}\n\n`).join('');
  return new Response(texto, {
    status: estado,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

/** Consume el generador y devuelve { fragmentos, resultado }. */
async function recoger(gen: ReturnType<typeof consultarChatbase>) {
  const fragmentos: string[] = [];
  while (true) {
    const { done, value } = await gen.next();
    if (done) return { fragmentos, resultado: value as import('./protocolo.js').CodigoError | null };
    fragmentos.push(value as string);
  }
}

// ---------------------------------------------------------------------------
// leerConfigChatbase
// ---------------------------------------------------------------------------

describe('leerConfigChatbase', () => {
  it('devuelve null si falta alguna variable', () => {
    const original = { ...process.env };
    delete process.env.CHATBASE_BOT_ID;
    delete process.env.CHATBASE_ORIGIN;
    delete process.env.CHATBASE_REFERER;
    expect(leerConfigChatbase()).toBeNull();
    Object.assign(process.env, original);
  });

  it('devuelve config con las tres variables presentes', () => {
    process.env.CHATBASE_BOT_ID = 'mi-bot';
    process.env.CHATBASE_ORIGIN = 'https://origen.com';
    process.env.CHATBASE_REFERER = 'https://origen.com/p';
    const cfg = leerConfigChatbase();
    expect(cfg).not.toBeNull();
    expect(cfg!.botId).toBe('mi-bot');
    delete process.env.CHATBASE_BOT_ID;
    delete process.env.CHATBASE_ORIGIN;
    delete process.env.CHATBASE_REFERER;
  });
});

// ---------------------------------------------------------------------------
// consultarChatbase — streaming normal
// ---------------------------------------------------------------------------

describe('consultarChatbase — streaming', () => {
  it('genera fragmentos de texto a partir de eventos text-delta', async () => {
    const eventos = [
      JSON.stringify({ type: 'text-delta', delta: 'Getsemaní' }),
      JSON.stringify({ type: 'text-delta', delta: ' está en el centro.' }),
      '[DONE]',
    ];
    const fetchMock = vi.fn().mockResolvedValue(respuestaSSE(eventos));

    const { fragmentos, resultado } = await recoger(
      consultarChatbase(CONFIG, UN_MENSAJE, 'conv-1', fetchMock),
    );

    expect(fragmentos).toEqual(['Getsemaní', ' está en el centro.']);
    expect(resultado).toBeNull();
  });

  it('termina limpiamente con [DONE] sin fragmento extra', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuestaSSE(['[DONE]']));
    const { fragmentos, resultado } = await recoger(
      consultarChatbase(CONFIG, UN_MENSAJE, 'conv-2', fetchMock),
    );
    expect(fragmentos).toHaveLength(0);
    expect(resultado).toBeNull();
  });

  it('envía solo el último mensaje y clientInitialMessages vacío (Chatbase usa conversationId)', async () => {
    const mensajes = [
      { role: 'user' as const, content: 'Hola' },
      { role: 'assistant' as const, content: '¡Hola! ¿En qué te ayudo?' },
      { role: 'user' as const, content: '¿Dónde está Bocagrande?' },
    ];
    const fetchMock = vi.fn().mockResolvedValue(respuestaSSE(['[DONE]']));

    await recoger(consultarChatbase(CONFIG, mensajes, 'conv-3', fetchMock));

    const llamada = fetchMock.mock.calls[0] as [string, RequestInit];
    const cuerpo = JSON.parse(llamada[1].body as string) as {
      message: string;
      conversationId: string;
      clientInitialMessages: unknown[];
    };

    expect(cuerpo.message).toBe('¿Dónde está Bocagrande?');
    // Siempre vacío: el historial lo mantiene Chatbase en su servidor via conversationId.
    expect(cuerpo.clientInitialMessages).toEqual([]);
    expect(cuerpo.conversationId).toBe('conv-3');
  });

  it('usa los headers Origin y Referer configurados', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuestaSSE(['[DONE]']));
    await recoger(consultarChatbase(CONFIG, UN_MENSAJE, 'conv-4', fetchMock));

    const llamada = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = llamada[1].headers as Record<string, string>;
    expect(headers['Origin']).toBe(CONFIG.origin);
    expect(headers['Referer']).toBe(CONFIG.referer);
  });
});

// ---------------------------------------------------------------------------
// consultarChatbase — errores HTTP
// ---------------------------------------------------------------------------

describe('consultarChatbase — errores HTTP', () => {
  it('devuelve "no-configurada" con HTTP 401', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 401 }));
    const { resultado } = await recoger(consultarChatbase(CONFIG, UN_MENSAJE, 'e-1', fetchMock));
    expect(resultado).toBe('no-configurada');
  });

  it('devuelve "no-configurada" con HTTP 403', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 403 }));
    const { resultado } = await recoger(consultarChatbase(CONFIG, UN_MENSAJE, 'e-2', fetchMock));
    expect(resultado).toBe('no-configurada');
  });

  it('devuelve "ocupada" con HTTP 429', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 429 }));
    const { resultado } = await recoger(consultarChatbase(CONFIG, UN_MENSAJE, 'e-3', fetchMock));
    expect(resultado).toBe('ocupada');
  });

  it('devuelve "servidor" con HTTP 500', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 500 }));
    const { resultado } = await recoger(consultarChatbase(CONFIG, UN_MENSAJE, 'e-4', fetchMock));
    expect(resultado).toBe('servidor');
  });
});

// ---------------------------------------------------------------------------
// consultarChatbase — errores de red y SSE malformados
// ---------------------------------------------------------------------------

describe('consultarChatbase — robustez', () => {
  it('devuelve "servidor" ante error de red', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    const { resultado } = await recoger(consultarChatbase(CONFIG, UN_MENSAJE, 'r-1', fetchMock));
    expect(resultado).toBe('servidor');
  });

  it('ignora líneas SSE malformadas y continúa procesando las válidas', async () => {
    const eventos = [
      '{malformed json{{',
      JSON.stringify({ type: 'unknown-event', data: 'x' }),
      JSON.stringify({ type: 'text-delta', delta: 'OK' }),
      '[DONE]',
    ];
    const fetchMock = vi.fn().mockResolvedValue(respuestaSSE(eventos));
    const { fragmentos } = await recoger(consultarChatbase(CONFIG, UN_MENSAJE, 'r-2', fetchMock));
    expect(fragmentos).toEqual(['OK']);
  });

  it('devuelve null cuando el stream cierra sin [DONE]', async () => {
    const eventos = [JSON.stringify({ type: 'text-delta', delta: 'texto' })];
    const fetchMock = vi.fn().mockResolvedValue(respuestaSSE(eventos));
    const { resultado } = await recoger(consultarChatbase(CONFIG, UN_MENSAJE, 'r-3', fetchMock));
    expect(resultado).toBeNull();
  });

  it('cancela sin error cuando el AbortSignal se activa', async () => {
    const controller = new AbortController();
    controller.abort(); // señal ya abortada antes de la llamada a fetch
    const fetchMock = vi.fn().mockImplementation(
      (_url: string, opts?: RequestInit) => {
        // Si la señal ya está abortada al momento del fetch, rechaza de inmediato.
        if (opts?.signal?.aborted) {
          return Promise.reject(new DOMException('Aborted', 'AbortError'));
        }
        return new Promise<Response>((_resolve, reject) => {
          opts?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        });
      },
    );
    const { resultado } = await recoger(
      consultarChatbase(CONFIG, UN_MENSAJE, 'r-4', fetchMock, controller.signal),
    );
    expect(resultado).toBeNull();
  });
});
