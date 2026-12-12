/**
 * AuthService sobre el backend FastAPI + MongoDB.
 * Reemplaza temporalmente Firebase para email/contraseña.
 * El JWT se guarda en sessionStorage (no localStorage, no password, no imagen).
 */
import { appConfig } from '@/config/appConfig';
import {
  AuthError,
  MENSAJE_ERROR,
  type AuthService,
  type CodigoAuthError,
  type ProveedorId,
  type ResultadoAcceso,
  type Rol,
  type Sesion,
} from './auth';

const BASE = appConfig.apiUrl;
const TOKEN_KEY = 'mare_jwt';

function mapearError(status: number): CodigoAuthError {
  if (status === 401 || status === 403) return 'credenciales';
  if (status === 409) return 'correo-en-uso';
  if (status === 422) return 'correo-invalido';
  if (status >= 500) return 'red';
  return 'desconocido';
}

async function llamar<T>(path: string, opciones: RequestInit = {}, token?: string | null): Promise<T> {
  let res: Response;
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    res = await fetch(`${BASE}${path}`, { headers, ...opciones });
  } catch {
    throw new AuthError('red', MENSAJE_ERROR.red);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const codigo = mapearError(res.status);
    throw new AuthError(codigo, MENSAJE_ERROR[codigo]);
  }
  return body as T;
}

interface BackendUser {
  uid: string;
  email: string;
  rol: string;
  nombre: string;
  access_token?: string;
}

function toSesion(u: BackendUser): Sesion {
  return {
    usuarioId: u.uid,
    rol: (u.rol as Rol) ?? null,
    nombre: u.nombre || u.email.split('@')[0],
    nombreProveedor: null,
    correo: u.email,
    correoVerificado: false,
    proveedores: ['password' as ProveedorId],
    simulada: false,
  };
}

const noDisponible = async (): Promise<never> => {
  throw new AuthError('no-configurado', MENSAJE_ERROR['no-configurado']);
};

export class HttpAuthService implements AuthService {
  readonly disponible = true;
  private token: string | null = sessionStorage.getItem(TOKEN_KEY);
  private sesion: Sesion | null = null;
  private oyentes = new Set<{ cb: (s: Sesion | null) => void; onError?: (e: AuthError) => void }>();

  constructor() {
    if (this.token) {
      this.refrescar().catch(() => this.limpiar());
    }
  }

  private emitir() {
    this.oyentes.forEach(({ cb }) => cb(this.sesion));
  }

  private limpiar() {
    this.token = null;
    this.sesion = null;
    sessionStorage.removeItem(TOKEN_KEY);
    this.emitir();
  }

  private async refrescar() {
    const data = await llamar<BackendUser>('/auth/me', { method: 'GET' }, this.token);
    this.sesion = toSesion(data);
    this.emitir();
  }

  observar(cb: (s: Sesion | null) => void, onError?: (e: AuthError) => void) {
    const oyente = { cb, onError };
    this.oyentes.add(oyente);
    cb(this.sesion);
    return () => { this.oyentes.delete(oyente); };
  }

  async iniciarConCorreo(correo: string, password: string): Promise<ResultadoAcceso> {
    const data = await llamar<BackendUser>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: correo.trim(), password }),
    });
    this.token = data.access_token!;
    sessionStorage.setItem(TOKEN_KEY, this.token);
    this.sesion = toSesion(data);
    this.emitir();
    return { tipo: 'ok', esNuevo: false };
  }

  async crearCuentaConCorreo({ nombre, correo, password, rol }: { nombre: string; correo: string; password: string; rol: Rol }): Promise<void> {
    const data = await llamar<BackendUser>('/auth/registro', {
      method: 'POST',
      body: JSON.stringify({ email: correo.trim(), password, rol, nombre: nombre.trim() }),
    });
    this.token = data.access_token!;
    sessionStorage.setItem(TOKEN_KEY, this.token);
    this.sesion = toSesion(data);
    this.emitir();
  }

  async cerrarSesion(): Promise<void> {
    this.limpiar();
  }

  async recuperarContrasena(_correo: string): Promise<void> {
    // El backend acepta la petición pero aún no envía correo (SMTP pendiente).
    await llamar('/auth/recuperar', { method: 'POST', body: JSON.stringify({ email: _correo.trim() }) });
  }

  async resultadoRedireccion(): Promise<ResultadoAcceso | null> {
    return null;
  }

  rolDeseado(): Rol | null { return null; }
  vinculacionPendiente() { return null; }
  descartarVinculacion() {}

  // Social login: deshabilitado temporalmente.
  iniciarConProveedor = noDisponible as AuthService['iniciarConProveedor'];

  // Sin implementación por ahora — se restaurarán con Firebase más adelante.
  completarPerfil = noDisponible as AuthService['completarPerfil'];
  vincularProveedor = noDisponible as AuthService['vincularProveedor'];
  desvincularProveedor = noDisponible as AuthService['desvincularProveedor'];
  agregarContrasena = noDisponible as AuthService['agregarContrasena'];
  enviarVerificacionCorreo = noDisponible as AuthService['enviarVerificacionCorreo'];

  async marcarSolicitudEnviada(_numero: string): Promise<void> {
    // Sin endpoint dedicado aún; el backend actualiza el estado en /registro/solicitud.
  }
}
