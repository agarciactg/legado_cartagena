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

  /**
   * Firebase Authentication + Firestore (perfiles y roles).
   * Valores PÚBLICOS del cliente web: la protección real está en firestore.rules
   * y en los dominios autorizados de la consola. Ver .env.example.
   */
  firebase: {
    apiKey: env.VITE_FIREBASE_API_KEY ?? '',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: env.VITE_FIREBASE_PROJECT_ID ?? '',
    appId: env.VITE_FIREBASE_APP_ID ?? '',
    usarEmulador: env.VITE_FIREBASE_USE_EMULATOR === 'true',
    hostEmulador: env.VITE_FIREBASE_EMULATOR_HOST || '127.0.0.1',
  },

  /**
   * Mapa del Malecón del Mar (Google Maps).
   * El Gran Malecón del Mar recorre la Avenida Santander, desde Las Tenazas hacia
   * Marbella, Crespo y La Boquilla. Centro y límites APROXIMADOS (referencias de
   * OpenStreetMap: Playas de Las Tenazas 10.4333,-75.5429 · Marbella 10.4368,-75.5356 ·
   * Crespo 10.4459,-75.5186). Ajustar cuando exista el trazado oficial.
   */
  mapa: {
    apiKey: env.VITE_GOOGLE_MAPS_API_KEY ?? '',
    /** Sin Map ID propio se usa el de demostración de Google (válido solo para desarrollo). */
    mapId: env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID',
    centro: { lat: 10.4392, lng: -75.5318 },
    zoom: 15,
    zoomMin: 12,
    /** El mapa no se deja arrastrar fuera de Cartagena. */
    limites: { north: 10.53, south: 10.36, east: -75.44, west: -75.6 },
  },

  /** Servicios simulados mientras no exista backend. */
  useMocks: env.VITE_USE_MOCKS !== 'false',
  /** Controles de demostración (imagen de ejemplo, foto borrosa, ?estado=...). */
  showDevTools: env.VITE_SHOW_DEV_TOOLS === 'true',
} as const;

/** La autenticación real solo se activa si hay un proyecto de Firebase configurado. */
export const authConfigurada = Boolean(appConfig.firebase.projectId && appConfig.firebase.apiKey);

export type AppConfig = typeof appConfig;
