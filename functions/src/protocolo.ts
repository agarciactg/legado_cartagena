/**
 * Protocolo entre la app y la función de Eva, y protecciones básicas del servidor.
 * Sin dependencias de Firebase ni del SDK: se prueba de forma aislada (protocolo.test.ts).
 *
 * Petición:  POST { mensajes: [{ rol: 'usuario' | 'eva', texto: string }, ...] }
 * Respuesta: NDJSON (una línea JSON por evento):
 *   { "tipo": "texto", "texto": "..." }      fragmento de la respuesta
 *   { "tipo": "fin", "cortado": boolean }   fin normal (cortado = se alcanzó el límite de longitud)
 *   { "tipo": "error", "codigo": CodigoError }
 * Errores antes de empezar a responder: estado HTTP + { "codigo": CodigoError }.
 */

export const LIMITES = {
  /** Mensajes de historial que se aceptan (usuario + Eva). */
  maxMensajes: 16,
  /** Caracteres por mensaje del usuario. */
  maxCaracteresUsuario: 600,
  /** Caracteres por respuesta previa de Eva reenviada como contexto. */
  maxCaracteresEva: 4000,
  /** Peticiones por IP y ventana (por instancia; en producción, complementar con App Check). */
  peticionesPorVentana: 20,
  ventanaMs: 10 * 60 * 1000,
} as const;

export type CodigoError =
  | 'metodo'
  | 'origen'
  | 'peticion-invalida'
  | 'limite'
  | 'no-configurada'
  | 'ocupada'
  | 'rechazo'
  | 'servidor';

export interface MensajeEva {
  rol: 'usuario' | 'eva';
  texto: string;
}

export interface MensajeClaude {
  role: 'user' | 'assistant';
  content: string;
}

export type Validacion = { ok: true; mensajes: MensajeClaude[]; sessionId?: string } | { ok: false };

/** Valida el historial: alterna usuario/Eva, empieza y termina en el usuario, sin textos vacíos ni enormes. */
export function validarPeticion(cuerpo: unknown): Validacion {
  if (!cuerpo || typeof cuerpo !== 'object') return { ok: false };
  const lista = (cuerpo as { mensajes?: unknown }).mensajes;
  if (!Array.isArray(lista) || lista.length === 0 || lista.length > LIMITES.maxMensajes) return { ok: false };

  const mensajes: MensajeClaude[] = [];
  for (let i = 0; i < lista.length; i++) {
    const m = lista[i] as Partial<MensajeEva> | null;
    if (!m || (m.rol !== 'usuario' && m.rol !== 'eva') || typeof m.texto !== 'string') return { ok: false };
    const esperado = i % 2 === 0 ? 'usuario' : 'eva';
    if (m.rol !== esperado) return { ok: false };
    const texto = m.texto.trim();
    const max = m.rol === 'usuario' ? LIMITES.maxCaracteresUsuario : LIMITES.maxCaracteresEva;
    if (!texto || texto.length > max) return { ok: false };
    mensajes.push({ role: m.rol === 'usuario' ? 'user' : 'assistant', content: texto });
  }
  if (mensajes[mensajes.length - 1].role !== 'user') return { ok: false };
  // sessionId opcional: identifica la sesión para mantener contexto en backends como Chatbase.
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const rawSession = (cuerpo as { sessionId?: unknown }).sessionId;
  const sessionId = typeof rawSession === 'string' && UUID_RE.test(rawSession.trim()) ? rawSession.trim() : undefined;
  return { ok: true, mensajes, sessionId };
}

/** Orígenes permitidos: los de desarrollo local más los configurados en EVA_ORIGENES (separados por comas). */
export function origenPermitido(origen: string | undefined, configurados: string | undefined): boolean {
  if (!origen) return false;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origen)) return true;
  return (configurados ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
    .includes(origen);
}

/** Límite de frecuencia en memoria (por instancia). Devuelve false si la clave superó el máximo. */
export function crearLimitador(max: number = LIMITES.peticionesPorVentana, ventanaMs: number = LIMITES.ventanaMs) {
  const registros = new Map<string, number[]>();
  return (clave: string, ahora = Date.now()): boolean => {
    const recientes = (registros.get(clave) ?? []).filter((t) => ahora - t < ventanaMs);
    if (recientes.length >= max) {
      registros.set(clave, recientes);
      return false;
    }
    recientes.push(ahora);
    registros.set(clave, recientes);
    if (registros.size > 5000) {
      // Evita crecer sin límite: descarta las claves más antiguas.
      for (const k of registros.keys()) {
        registros.delete(k);
        if (registros.size <= 4000) break;
      }
    }
    return true;
  };
}

export const linea = (evento: { tipo: 'texto'; texto: string } | { tipo: 'fin'; cortado: boolean } | { tipo: 'error'; codigo: CodigoError }) =>
  `${JSON.stringify(evento)}\n`;
