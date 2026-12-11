/**
 * Autenticación de MareApp: contrato común, errores normalizados y la
 * implementación "sin configurar".
 *
 * - Implementación real: Firebase Authentication (services/firebase/authFirebase.ts),
 *   que se descarga bajo demanda solo si hay un proyecto configurado.
 * - Sin proyecto configurado: no existe ninguna sesión real. Solo en desarrollo se
 *   puede simular una sesión de vendedor (en memoria) para revisar pantallas.
 *
 * Seguridad: las contraseñas nunca pasan por este código más allá de la llamada al
 * SDK; los tokens los gestiona el SDK oficial. Nada se guarda en sessionStorage
 * salvo la intención de rol (vendedor/consumidor) durante una redirección OAuth.
 */
export type Rol = 'vendedor' | 'consumidor';

export type ProveedorSocial = 'google' | 'microsoft' | 'facebook';
/** Identificadores de proveedor tal como los usa Firebase. */
export type ProveedorId = 'password' | 'google.com' | 'microsoft.com' | 'facebook.com';

export const PROVEEDOR_ID: Record<ProveedorSocial, ProveedorId> = {
  google: 'google.com',
  microsoft: 'microsoft.com',
  facebook: 'facebook.com',
};

export const NOMBRE_PROVEEDOR: Record<ProveedorId, string> = {
  password: 'Correo y contraseña',
  'google.com': 'Google',
  'microsoft.com': 'Microsoft',
  'facebook.com': 'Facebook',
};

export type EstadoRegistroVendedor = 'incompleto' | 'enviado';

export interface Sesion {
  usuarioId: string;
  /** null = cuenta autenticada que aún no eligió tipo de usuario (falta completar perfil). */
  rol: Rol | null;
  nombre: string;
  /** Nombre que entregó el proveedor externo (si lo hubo): no se vuelve a pedir. */
  nombreProveedor: string | null;
  correo: string | null;
  correoVerificado: boolean;
  proveedores: ProveedorId[];
  /** Solo vendedores: avance del registro comercial de 5 pasos. */
  estadoRegistro?: EstadoRegistroVendedor;
  numeroSolicitud?: string;
  /** true si la sesión fue creada con el control de demostración (sin cuenta real). */
  simulada: boolean;
}

export type CodigoAuthError =
  | 'no-configurado'
  | 'cancelado'
  | 'popup-bloqueado'
  | 'credenciales'
  | 'correo-en-uso'
  | 'contrasena-debil'
  | 'correo-invalido'
  | 'demasiados-intentos'
  | 'red'
  | 'proveedor-no-habilitado'
  | 'dominio-no-autorizado'
  | 'requiere-login-reciente'
  | 'ultimo-metodo'
  | 'ya-vinculado'
  | 'credencial-en-uso'
  | 'cuenta-deshabilitada'
  | 'perfil'
  | 'desconocido';

export class AuthError extends Error {
  constructor(
    public readonly codigo: CodigoAuthError,
    message: string,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

/** Mensajes para la persona usuaria (sin detalles técnicos ni datos sensibles). */
export const MENSAJE_ERROR: Record<CodigoAuthError, string> = {
  'no-configurado': 'El inicio de sesión todavía no está conectado en esta versión.',
  cancelado: 'Cancelaste el inicio de sesión. Puedes intentarlo de nuevo cuando quieras.',
  'popup-bloqueado': 'Tu navegador bloqueó la ventana de inicio de sesión. Te llevaremos a la página del proveedor.',
  credenciales: 'El correo o la contraseña no son correctos.',
  'correo-en-uso': 'Ya existe una cuenta con este correo. Inicia sesión con el método que usaste antes.',
  'contrasena-debil': 'La contraseña es muy débil. Usa al menos 8 caracteres, una mayúscula y un número.',
  'correo-invalido': 'Revisa el correo. Ej.: nombre@correo.com',
  'demasiados-intentos': 'Hubo demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
  red: 'No pudimos conectar con el servicio de inicio de sesión. Revisa tu conexión.',
  'proveedor-no-habilitado': 'Este método de inicio de sesión aún no está habilitado. Usa otro método.',
  'dominio-no-autorizado': 'Este sitio no está autorizado para iniciar sesión con el proveedor. Hay que añadirlo en la configuración.',
  'requiere-login-reciente': 'Por seguridad, vuelve a iniciar sesión y repite la acción.',
  'ultimo-metodo': 'No puedes quitar tu único método de acceso. Agrega otro primero.',
  'ya-vinculado': 'Ese método ya está vinculado a tu cuenta.',
  'credencial-en-uso': 'Esa cuenta del proveedor ya está vinculada a otra cuenta de MareApp.',
  'cuenta-deshabilitada': 'Esta cuenta está deshabilitada. Solicita orientación.',
  perfil: 'No pudimos guardar o leer tu perfil. Inténtalo de nuevo.',
  desconocido: 'Ocurrió un error inesperado. Inténtalo de nuevo.',
};

export type ResultadoAcceso =
  | { tipo: 'ok'; esNuevo: boolean; vinculado?: ProveedorSocial }
  | { tipo: 'redirigiendo' }
  /** El correo ya tiene cuenta con otro método: hay que entrar con ese método y se vincula. */
  | { tipo: 'requiere_vinculacion'; correo: string | null; proveedor: ProveedorSocial };

export interface VinculacionPendiente {
  correo: string | null;
  proveedor: ProveedorSocial;
}

export interface AuthService {
  /** true si hay un proveedor de autenticación real configurado. */
  readonly disponible: boolean;
  /** Notifica la sesión actual y cada cambio. Devuelve la función para dejar de escuchar. */
  observar(cb: (s: Sesion | null) => void, onError?: (e: AuthError) => void): () => void;
  iniciarConCorreo(correo: string, password: string): Promise<ResultadoAcceso>;
  crearCuentaConCorreo(datos: { nombre: string; correo: string; password: string; rol: Rol }): Promise<void>;
  iniciarConProveedor(proveedor: ProveedorSocial, rolDeseado?: Rol): Promise<ResultadoAcceso>;
  /** Resultado de un inicio de sesión por redirección (si lo hubo). */
  resultadoRedireccion(): Promise<ResultadoAcceso | null>;
  /** Rol elegido antes de salir a la página del proveedor (redirección). */
  rolDeseado(): Rol | null;
  vinculacionPendiente(): VinculacionPendiente | null;
  descartarVinculacion(): void;
  recuperarContrasena(correo: string): Promise<void>;
  /** Crea o actualiza el perfil con el rol (solo lo que falta tras un proveedor externo). */
  completarPerfil(datos: { rol: Rol; nombre: string }): Promise<void>;
  /** Registro comercial: marca el perfil del vendedor como "solicitud enviada". */
  marcarSolicitudEnviada(numero: string): Promise<void>;
  vincularProveedor(proveedor: ProveedorSocial): Promise<void>;
  desvincularProveedor(id: ProveedorId): Promise<void>;
  /** Permite entrar también con correo y contraseña a quien se registró con un proveedor. */
  agregarContrasena(password: string): Promise<void>;
  enviarVerificacionCorreo(): Promise<void>;
  cerrarSesion(): Promise<void>;
  /** SOLO DESARROLLO y solo sin autenticación real: sesión de vendedor simulada. */
  simularSesionVendedor?(): Sesion;
}

const noConfigurado = async (): Promise<never> => {
  throw new AuthError('no-configurado', MENSAJE_ERROR['no-configurado']);
};

/**
 * Sin proyecto de Firebase configurado no existen sesiones reales.
 * Todas las acciones responden "no configurado" (la interfaz lo explica y no
 * presenta botones como si funcionaran).
 */
export class AuthNoConfigurada implements AuthService {
  readonly disponible = false;
  private sesion: Sesion | null = null;
  private oyentes = new Set<(s: Sesion | null) => void>();

  observar(cb: (s: Sesion | null) => void) {
    this.oyentes.add(cb);
    cb(this.sesion);
    return () => {
      this.oyentes.delete(cb);
    };
  }
  private emitir() {
    this.oyentes.forEach((cb) => cb(this.sesion));
  }
  iniciarConCorreo = noConfigurado;
  crearCuentaConCorreo = noConfigurado;
  iniciarConProveedor = noConfigurado;
  async resultadoRedireccion() {
    return null;
  }
  rolDeseado() {
    return null;
  }
  vinculacionPendiente() {
    return null;
  }
  descartarVinculacion() {}
  recuperarContrasena = noConfigurado;
  completarPerfil = noConfigurado;
  async marcarSolicitudEnviada() {
    // Sin cuenta real no hay perfil que actualizar.
  }
  vincularProveedor = noConfigurado;
  desvincularProveedor = noConfigurado;
  agregarContrasena = noConfigurado;
  enviarVerificacionCorreo = noConfigurado;
  async cerrarSesion() {
    this.sesion = null;
    this.emitir();
  }
  simularSesionVendedor(): Sesion {
    this.sesion = {
      usuarioId: 'demo-vendedor',
      rol: 'vendedor',
      nombre: 'Vendedor de prueba',
      nombreProveedor: null,
      correo: null,
      correoVerificado: false,
      proveedores: [],
      estadoRegistro: 'incompleto',
      simulada: true,
    };
    this.emitir();
    return this.sesion;
  }
}

/** Valida destinos internos para "volver" tras iniciar sesión (evita redirecciones abiertas). */
export function destinoSeguro(ruta: string | null | undefined): string | null {
  if (!ruta || !ruta.startsWith('/') || ruta.startsWith('//') || ruta.includes('\\')) return null;
  return ruta;
}

/** A dónde llevar a alguien según su sesión. */
export function destinoPorSesion(s: Sesion, volver?: string | null): string {
  if (!s.rol) return '/completar-perfil';
  const v = destinoSeguro(volver);
  if (v) return v;
  return s.rol === 'vendedor' ? '/vendedor/panel' : '/explorar';
}
