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
  /** Alcance: toda Cartagena (el Malecón del Mar es una de sus zonas). */
  lugar: 'Cartagena',
  ciudad: 'Cartagena de Indias',
  eslogan: 'Cartagena se mueve contigo.',

  marca: {
    logoPrincipal,
    logoEmblema,
    /** Ilustración provisional. Sustituir por una foto real del Malecón (ver PENDIENTES.md). */
    imagenMalecon,
    imagenMaleconAlt: 'Ilustración de la costa de Cartagena al atardecer',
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
   * Mapa de Cartagena (Google Maps): de Bocagrande y el Centro histórico al Malecón
   * del Mar (Av. Santander: Las Tenazas → Marbella → Crespo → La Boquilla).
   * Referencias de OpenStreetMap: Playa de Bocagrande 10.3993,-75.5597 · Plaza de
   * Santo Domingo 10.4243,-75.5520 · Castillo San Felipe 10.4227,-75.5394 ·
   * Playas de Las Tenazas 10.4333,-75.5429 · Crespo 10.4459,-75.5186.
   */
  mapa: {
    apiKey: env.VITE_GOOGLE_MAPS_API_KEY ?? '',
    /** Sin Map ID propio se usa el de demostración de Google (válido solo para desarrollo). */
    mapId: env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID',
    centro: { lat: 10.4215, lng: -75.5450 },
    zoom: 14,
    zoomMin: 12,
    /** El mapa no se deja arrastrar fuera de Cartagena. */
    limites: { north: 10.53, south: 10.36, east: -75.44, west: -75.6 },
  },

  /**
   * Eva: asistente de preguntas sobre Cartagena. La app solo conoce la URL de la función
   * de servidor (functions/src/index.ts); la clave de la API de IA vive allí, nunca aquí.
   * Sin URL, el chat muestra que Casianna aún no está conectada.
   */
  eva: {
    apiUrl: env.VITE_EVA_API_URL ?? '',
    /** Texto del homenaje. PENDIENTE: confirmar la referencia y el permiso para citar a una persona real (PENDIENTES.md). */
    homenaje: 'Su nombre es un homenaje a las palenqueras de Cartagena.',
  },

  /**
   * Ruta o URL base del backend FastAPI.
   * Desarrollo: '/api/v1' (Vite hace proxy → localhost:8000, sin CORS).
   * Producción mismo origen: '/api/v1'.
   * Producción origen distinto: 'https://api.mareapp.co/api/v1'.
   */
  apiUrl: env.VITE_API_URL ?? '/api/v1',

  /** Servicios simulados mientras no exista backend. */
  useMocks: env.VITE_USE_MOCKS !== 'false',
  /** Controles de demostración (imagen de ejemplo, foto borrosa, ?estado=...). */
  showDevTools: env.VITE_SHOW_DEV_TOOLS === 'true',
} as const;

/** La autenticación real solo se activa si hay un proyecto de Firebase configurado. */
export const authConfigurada = Boolean(appConfig.firebase.projectId && appConfig.firebase.apiKey);

export type AppConfig = typeof appConfig;
