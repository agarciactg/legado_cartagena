/**
 * Configuración central de la aplicación.
 * Todo lo que el brief marca como "provisional" o "por definir" vive aquí
 * para poder cambiarse sin tocar componentes.
 */
import logoPrincipal from '@/assets/logo_y_slogan.jpeg';
import logoEmblema from '@/assets/logo_tipo.jpeg';
import imagenMalecon from '@/assets/malecon.svg';

const env = import.meta.env;

export const appConfig = {
  /** Nombre provisional del producto (coincide con el logotipo aprobado). */
  appName: 'MareApp',
  lugar: 'Malecón del Mar',
  ciudad: 'Cartagena',
  eslogan: 'Cartagena se mueve contigo.',

  marca: {
    logoPrincipal,
    logoEmblema,
    /** Ilustración provisional. Sustituir por una foto real del Malecón (ver PENDIENTES.md). */
    imagenMalecon,
    imagenMaleconAlt: 'Ilustración del Malecón del Mar de Cartagena al atardecer',
    imagenEsProvisional: true,
  },

  documentos: {
    /** Tamaño máximo por archivo. Valor provisional: pendiente de definir. */
    maxSizeMB: 8,
    tiposAceptados: ['image/jpeg', 'image/png'] as const,
    extensionesTexto: 'JPG o PNG',
    /** Lado mínimo (px) para considerar una foto con nitidez suficiente en la revisión local. */
    ladoMinimoPx: 600,
  },

  registro: {
    edadMinima: null as number | null, // Pendiente de negocio
    maxDescripcion: 240,
    tiempoRespuesta: 'por definir',
  },

  /** Verificación pública de vendedores (entidad indicada por el equipo; integración pendiente). */
  verificacion: {
    entidad: 'Cámara de Comercio',
    etiquetaVerificado: 'Verificado por la Cámara de Comercio',
    etiquetaPendiente: 'Verificación pendiente',
  },

  /**
   * Formato del código QR de cada vendedor. PROVISIONAL (ver PENDIENTES.md).
   * Se aceptan: "mareapp:vendedor:MAV-0001", una URL .../v/MAV-0001 o el código solo.
   */
  qr: {
    esquema: 'mareapp:vendedor:',
    patronCodigo: /^MAV-[A-Z0-9]{4,10}$/,
    ejemploCodigo: 'MAV-0001',
  },

  /** Servicios simulados mientras no exista backend. */
  useMocks: env.VITE_USE_MOCKS !== 'false',
  /** Controles de demostración (imagen de ejemplo, foto borrosa, ?estado=...). */
  showDevTools: env.VITE_SHOW_DEV_TOOLS === 'true',
} as const;

export type AppConfig = typeof appConfig;
