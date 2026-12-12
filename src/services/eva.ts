/**
 * Eva: cliente del chat. Habla SOLO con la función de servidor de MareApp (functions/src/index.ts),
 * que es la que guarda la clave de la IA. El historial vive en memoria mientras el chat está abierto:
 * no se guarda en localStorage ni en sessionStorage.
 *
 * Protocolo (NDJSON): ver functions/src/protocolo.ts.
 */
import { appConfig } from '@/config/appConfig';

export interface MensajeEva {
  rol: 'usuario' | 'eva';
  texto: string;
}

export type CodigoErrorEva =
  | 'no-configurada'
  | 'red'
  | 'limite'
  | 'ocupada'
  | 'rechazo'
  | 'peticion-invalida'
  | 'origen'
  | 'servidor';

export const MENSAJE_ERROR_EVA: Record<CodigoErrorEva, string> = {
  'no-configurada': 'Casianna aún no está conectada. Cuando el equipo configure el servicio, podrás preguntarle aquí.',
  red: 'No pude conectar con Casianna. Revisa tu conexión e inténtalo de nuevo.',
  limite: 'Has hecho muchas preguntas seguidas. Espera unos minutos y vuelve a intentarlo.',
  ocupada: 'Casianna está muy ocupada en este momento. Inténtalo de nuevo en un rato.',
  rechazo: 'Casianna no puede responder a esa pregunta. Prueba con otra sobre Cartagena.',
  'peticion-invalida': 'No pude enviar esa pregunta. Escríbela de nuevo con menos texto.',
  origen: 'Este sitio no está autorizado para hablar con Casianna.',
  servidor: 'Casianna tuvo un problema al responder. Inténtalo de nuevo.',
};

export class EvaError extends Error {
  constructor(public readonly codigo: CodigoErrorEva) {
    super(MENSAJE_ERROR_EVA[codigo]);
    this.name = 'EvaError';
  }
}

export interface EvaService {
  readonly configurada: boolean;
  /** Envía el historial (que termina en la pregunta del usuario) y entrega la respuesta por fragmentos. */
  preguntar(historial: MensajeEva[], alRecibir: (fragmento: string) => void, signal?: AbortSignal, sessionId?: string): Promise<{ cortado: boolean }>;
}

export const LIMITES_EVA = {
  /** Deben coincidir con functions/src/protocolo.ts. */
  maxCaracteres: 600,
  maxMensajes: 16,
} as const;

const CODIGOS = new Set<string>(Object.keys(MENSAJE_ERROR_EVA));
const codigoValido = (c: unknown): CodigoErrorEva => (typeof c === 'string' && CODIGOS.has(c) ? (c as CodigoErrorEva) : 'servidor');

/** Recorta el historial a los últimos mensajes permitidos, empezando siempre por una pregunta del usuario. */
export function recortarHistorial(historial: MensajeEva[]): MensajeEva[] {
  let h = historial.slice(-LIMITES_EVA.maxMensajes);
  while (h.length && h[0].rol !== 'usuario') h = h.slice(1);
  return h;
}

export class EvaHttp implements EvaService {
  readonly configurada = true;
  constructor(private readonly url: string, private readonly fetcher: typeof fetch = (...a) => fetch(...a)) {}

  async preguntar(historial: MensajeEva[], alRecibir: (f: string) => void, signal?: AbortSignal, sessionId?: string) {
    let res: Response;
    try {
      res = await this.fetcher(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensajes: recortarHistorial(historial), sessionId }),
        signal,
      });
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') throw e;
      throw new EvaError('red');
    }
    if (!res.ok || !res.body) {
      const cuerpo = await res.json().catch(() => null);
      throw new EvaError(res.status === 429 ? 'limite' : codigoValido(cuerpo?.codigo));
    }

    const lector = res.body.getReader();
    const decodificador = new TextDecoder();
    let pendiente = '';
    const estado: { fin: { cortado: boolean } | null } = { fin: null };

    const procesar = (lineaTexto: string) => {
      if (!lineaTexto.trim()) return;
      let evento: { tipo?: string; texto?: unknown; cortado?: unknown; codigo?: unknown };
      try {
        evento = JSON.parse(lineaTexto);
      } catch {
        throw new EvaError('servidor');
      }
      if (evento.tipo === 'texto' && typeof evento.texto === 'string') alRecibir(evento.texto);
      else if (evento.tipo === 'fin') estado.fin = { cortado: evento.cortado === true };
      else if (evento.tipo === 'error') throw new EvaError(codigoValido(evento.codigo));
    };

    try {
      for (;;) {
        const { value, done } = await lector.read();
        if (done) break;
        pendiente += decodificador.decode(value, { stream: true });
        const lineas = pendiente.split('\n');
        pendiente = lineas.pop() ?? '';
        lineas.forEach(procesar);
      }
      procesar(pendiente + decodificador.decode());
    } catch (e) {
      if (e instanceof EvaError || (e as Error)?.name === 'AbortError') throw e;
      throw new EvaError('red');
    }
    // Si la conexión se corta sin el evento final, no damos la respuesta por completa.
    if (!estado.fin) throw new EvaError('red');
    return estado.fin;
  }
}

export class EvaNoConfigurada implements EvaService {
  readonly configurada = false;
  async preguntar(): Promise<never> {
    throw new EvaError('no-configurada');
  }
}

export const evaService: EvaService = appConfig.eva.apiUrl ? new EvaHttp(appConfig.eva.apiUrl) : new EvaNoConfigurada();
