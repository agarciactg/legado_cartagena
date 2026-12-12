/**
 * Chat con Eva, la asistente virtual de Cartagena.
 * - Botón de entrada (variante "home" dentro de la portada, "flotante" en el área de consumidores).
 * - Panel accesible (diálogo modal, Escape para cerrar, foco contenido y devuelto al botón).
 * - La conversación vive solo en memoria: no se guarda en el navegador.
 * - Si el servicio no está configurado, lo dice con claridad y no simula respuestas.
 */
import { createPortal } from 'react-dom';
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { appConfig } from '@/config/appConfig';
import { Icon } from '@/components/Icon';
import { EvaAvatar } from '@/components/Palenquera';
import { EvaError, evaService, LIMITES_EVA, MENSAJE_ERROR_EVA, type CodigoErrorEva, type EvaService, type MensajeEva } from '@/services/eva';


/** Convierte el markdown simple del bot (negritas, saltos de línea) en nodos React. */
function renderizarTexto(texto: string): React.ReactNode[] {
  const nodos: React.ReactNode[] = [];
  const partes = texto.split(/(\*\*[^*]+\*\*)/g);
  partes.forEach((parte, i) => {
    if (parte.startsWith('**') && parte.endsWith('**')) {
      nodos.push(<strong key={`b${i}`}>{parte.slice(2, -2)}</strong>);
    } else {
      parte.split('\n').forEach((linea, j, _arr) => {
        if (j > 0) nodos.push(<br key={`br${i}-${j}`} />);
        if (linea) nodos.push(linea);
      });
    }
  });
  return nodos;
}

const SUGERENCIAS = [
  '¿Qué comida típica debo probar?',
  '¿Cuánto suele costar una cocada?',
  '¿Qué hay para ver en Getsemaní?',
  '¿Cómo sé si un vendedor está verificado?',
];

interface EvaChatProps {
  variante?: 'home' | 'flotante';
  /** Inyectable en pruebas. */
  servicio?: EvaService;
}

export function EvaChat({ variante = 'flotante', servicio = evaService }: EvaChatProps) {
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<MensajeEva[]>([]);
  const [borrador, setBorrador] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<CodigoErrorEva | null>(null);
  const [cortado, setCortado] = useState(false);

  const botonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const entradaRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef(crypto.randomUUID());
  const titulo = useId();

  useEffect(() => () => abortRef.current?.abort(), []);

  // Al abrir: foco en la caja de texto (o en cerrar si Eva no está conectada) y sin scroll de fondo.
  useEffect(() => {
    if (!abierto) return;
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const destino = servicio.configurada ? entradaRef.current : panelRef.current?.querySelector<HTMLElement>('.eva-cerrar');
    destino?.focus();
    return () => {
      document.body.style.overflow = previo;
    };
  }, [abierto, servicio.configurada]);

  useEffect(() => {
    if (!abierto) return;
    const alEscape = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
    };
    document.addEventListener('keydown', alEscape);
    return () => document.removeEventListener('keydown', alEscape);
  }, [abierto]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [mensajes, error, enviando]);

  const cerrar = () => {
    setAbierto(false);
    botonRef.current?.focus();
  };

  const responder = async (historial: MensajeEva[]) => {
    setMensajes([...historial, { rol: 'eva', texto: '' }]);
    setError(null);
    setCortado(false);
    setEnviando(true);
    const control = new AbortController();
    abortRef.current = control;
    try {
      const fin = await servicio.preguntar(
        historial,
        (fragmento) =>
          setMensajes((ms) => {
            const copia = ms.slice();
            const ultimo = copia[copia.length - 1];
            copia[copia.length - 1] = { ...ultimo, texto: ultimo.texto + fragmento };
            return copia;
          }),
        control.signal,
        sessionIdRef.current,
      );
      setCortado(fin.cortado);
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
      // Una respuesta incompleta no se muestra como si fuera completa.
      setMensajes(historial);
      setError(e instanceof EvaError ? e.codigo : 'servidor');
    } finally {
      if (abortRef.current === control) abortRef.current = null;
      setEnviando(false);
    }
  };

  const enviar = (texto: string) => {
    const t = texto.trim().slice(0, LIMITES_EVA.maxCaracteres);
    if (!t || enviando || !servicio.configurada) return;
    // Si la pregunta anterior falló, se reemplaza por la nueva para mantener el turno alterno.
    const base = mensajes[mensajes.length - 1]?.rol === 'usuario' ? mensajes.slice(0, -1) : mensajes;
    setBorrador('');
    // La sugerencia pulsada desaparece: el foco pasa a la caja de texto para no perderse.
    entradaRef.current?.focus();
    void responder([...base, { rol: 'usuario', texto: t }]);
  };

  const alEnviar = (e: FormEvent) => {
    e.preventDefault();
    enviar(borrador);
  };

  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      enviar(borrador);
    }
  };

  // Mantiene el foco dentro del diálogo y cierra con Escape.
  const alTeclaPanel = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Tab' || !panelRef.current) return;
    const focos = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), textarea:not([disabled]), a[href]'),
    );
    if (!focos.length) return;
    const primero = focos[0];
    const ultimo = focos[focos.length - 1];
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  };

  const ultimoUsuario = mensajes[mensajes.length - 1]?.rol === 'usuario';

  return (
    <>
      <button
        ref={botonRef}
        type="button"
        className={variante === 'home' ? 'eva-entry' : 'eva-fab'}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        onClick={() => setAbierto(true)}
      >
        <EvaAvatar />
        {variante === 'home' ? (
          <span className="eva-entry-body">
            <span className="eva-entry-title">Pregúntale a Casianna</span>
            <span className="eva-entry-text">Lugares, precios y datos de Cartagena</span>
          </span>
        ) : (
          <span className="eva-fab-text">Pregúntale a Casianna</span>
        )}
      </button>

      {abierto &&
        createPortal(
        <div className="eva-capa" onMouseDown={(e) => e.target === e.currentTarget && cerrar()}>
          <section ref={panelRef} className="eva-panel" role="dialog" aria-modal="true" aria-labelledby={titulo} onKeyDown={alTeclaPanel}>
            <header className="eva-head">
              <EvaAvatar />
              <div className="eva-head-text">
                <h2 id={titulo}>Casianna</h2>
                <p>Asistente virtual · Cartagena</p>
              </div>
              <button type="button" className="eva-cerrar" aria-label="Cerrar chat" onClick={cerrar}>
                <Icon name="x" />
              </button>
            </header>

            <div ref={logRef} className="eva-log" role="log" aria-live="polite" aria-busy={enviando} aria-label="Conversación con Casianna">
              <div className="eva-msg eva-msg--eva">
                <p>
                  ¡Hola! Soy Casianna, la asistente virtual de {appConfig.appName}. Pregúntame por lugares, comida, costumbres o precios
                  aproximados en Cartagena.
                </p>
                <p className="eva-homenaje">{appConfig.eva.homenaje}</p>
              </div>

              {mensajes.map((m, i) =>
                m.rol === 'eva' && !m.texto ? null : (
                  <div key={i} className={`eva-msg eva-msg--${m.rol}`}>
                    <span className="sr-only">{m.rol === 'usuario' ? 'Tú: ' : 'Casianna: '}</span>
                    <p>{renderizarTexto(m.texto)}</p>
                  </div>
                ),
              )}

              {enviando && !mensajes[mensajes.length - 1]?.texto && (
                <div className="eva-msg eva-msg--eva eva-escribiendo" aria-label="Casianna está escribiendo">
                  <i /><i /><i />
                </div>
              )}

              {cortado && <p className="eva-nota">La respuesta se cortó por su longitud. Puedes pedirle que continúe.</p>}

              {!servicio.configurada && (
                <p className="eva-aviso" role="note">
                  <Icon name="info" />
                  {MENSAJE_ERROR_EVA['no-configurada']}
                </p>
              )}

              {error && (
                <div className="eva-error" role="alert">
                  <p>{MENSAJE_ERROR_EVA[error]}</p>
                  {ultimoUsuario && error !== 'rechazo' && error !== 'no-configurada' && (
                    <button type="button" className="eva-reintentar" onClick={() => void responder(mensajes)}>
                      <Icon name="refresh" /> Reintentar
                    </button>
                  )}
                </div>
              )}
            </div>

            {servicio.configurada && mensajes.length === 0 && (
              <div className="eva-sugerencias" role="group" aria-label="Preguntas sugeridas">
                {SUGERENCIAS.map((s) => (
                  <button key={s} type="button" onClick={() => enviar(s)} disabled={enviando}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            <form className="eva-form" onSubmit={alEnviar}>
              <label htmlFor={`${titulo}-entrada`} className="sr-only">
                Escribe tu pregunta para Casianna
              </label>
              <textarea
                id={`${titulo}-entrada`}
                ref={entradaRef}
                rows={1}
                value={borrador}
                maxLength={LIMITES_EVA.maxCaracteres}
                placeholder={servicio.configurada ? 'Escribe tu pregunta…' : 'Casianna aún no está conectada'}
                disabled={!servicio.configurada}
                onChange={(e) => setBorrador(e.target.value)}
                onKeyDown={alTeclear}
              />
              <button type="submit" className="eva-enviar" aria-label="Enviar pregunta" disabled={!servicio.configurada || enviando || !borrador.trim()}>
                <Icon name="arrowRight" />
              </button>
            </form>
            <p className="eva-legal">Casianna usa inteligencia artificial y puede equivocarse. Confirma precios y horarios en el lugar y no compartas datos personales.</p>
          </section>
        </div>,
          // En el body: así ningún contexto de apilamiento de la página queda por encima del chat.
          document.body,
        )}
    </>
  );
}
