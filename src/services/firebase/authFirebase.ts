/**
 * AuthService sobre Firebase Authentication + perfil en Firestore (usuarios/{uid}).
 *
 * Proveedores: correo/contraseña, Google, Microsoft (OAuth "microsoft.com") y Facebook.
 * Los secretos de cliente de Microsoft y Facebook se configuran en la consola de
 * Firebase; el navegador nunca los ve. El SDK oficial gestiona tokens y sesión.
 *
 * Vinculación de cuentas (una cuenta por correo, configuración por defecto de Firebase):
 * si alguien entra con un proveedor cuyo correo ya tiene cuenta con otro método,
 * Firebase responde `auth/account-exists-with-different-credential`. Guardamos esa
 * credencial SOLO EN MEMORIA, pedimos entrar con el método anterior y, al hacerlo,
 * la vinculamos con `linkWithCredential`. Así no se crean cuentas duplicadas.
 */
import { FirebaseError } from 'firebase/app';
import {
  EmailAuthProvider,
  FacebookAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  getRedirectResult,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  unlink,
  updatePassword,
  updateProfile,
  type AuthCredential,
  type AuthProvider,
  type User,
  type UserCredential,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  AuthError,
  MENSAJE_ERROR,
  type AuthService,
  type CodigoAuthError,
  type EstadoRegistroVendedor,
  type ProveedorId,
  type ProveedorSocial,
  type ResultadoAcceso,
  type Rol,
  type Sesion,
  type VinculacionPendiente,
} from '../auth';
import { firebase } from './app';

const CLAVE_ROL = 'mareapp:auth:rol-deseado';
const PROVEEDORES_CONOCIDOS: ProveedorId[] = ['password', 'google.com', 'microsoft.com', 'facebook.com'];

interface PerfilDoc {
  rol: Rol;
  nombre: string;
  correo?: string | null;
  estadoRegistro?: EstadoRegistroVendedor;
  numeroSolicitud?: string;
}

function crearProveedor(p: ProveedorSocial): AuthProvider {
  switch (p) {
    case 'google': {
      const g = new GoogleAuthProvider();
      g.setCustomParameters({ prompt: 'select_account' });
      return g;
    }
    case 'microsoft': {
      // Cuentas personales y de organizaciones ("common"). Para limitar a un tenant: tenant: '<id>'.
      const m = new OAuthProvider('microsoft.com');
      m.addScope('email');
      m.setCustomParameters({ prompt: 'select_account' });
      return m;
    }
    case 'facebook': {
      const f = new FacebookAuthProvider();
      f.addScope('email');
      return f;
    }
  }
}

function credencialDeError(p: ProveedorSocial, e: FirebaseError): AuthCredential | null {
  if (p === 'google') return GoogleAuthProvider.credentialFromError(e);
  if (p === 'facebook') return FacebookAuthProvider.credentialFromError(e);
  return OAuthProvider.credentialFromError(e);
}

const CODIGOS: Record<string, CodigoAuthError> = {
  'auth/popup-closed-by-user': 'cancelado',
  'auth/cancelled-popup-request': 'cancelado',
  'auth/user-cancelled': 'cancelado',
  'auth/redirect-cancelled-by-user': 'cancelado',
  'auth/popup-blocked': 'popup-bloqueado',
  'auth/invalid-credential': 'credenciales',
  'auth/invalid-login-credentials': 'credenciales',
  'auth/wrong-password': 'credenciales',
  'auth/user-not-found': 'credenciales',
  'auth/missing-password': 'credenciales',
  'auth/email-already-in-use': 'correo-en-uso',
  'auth/weak-password': 'contrasena-debil',
  'auth/password-does-not-meet-requirements': 'contrasena-debil',
  'auth/invalid-email': 'correo-invalido',
  'auth/missing-email': 'correo-invalido',
  'auth/too-many-requests': 'demasiados-intentos',
  'auth/network-request-failed': 'red',
  'auth/timeout': 'red',
  'auth/operation-not-allowed': 'proveedor-no-habilitado',
  'auth/configuration-not-found': 'proveedor-no-habilitado',
  'auth/invalid-oauth-client-id': 'proveedor-no-habilitado',
  'auth/unauthorized-domain': 'dominio-no-autorizado',
  'auth/requires-recent-login': 'requiere-login-reciente',
  'auth/provider-already-linked': 'ya-vinculado',
  'auth/credential-already-in-use': 'credencial-en-uso',
  'auth/user-disabled': 'cuenta-deshabilitada',
  'auth/invalid-api-key': 'no-configurado',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'no-configurado',
  'permission-denied': 'perfil',
  unavailable: 'red',
  'deadline-exceeded': 'red',
};

export function normalizarError(e: unknown, porDefecto: CodigoAuthError = 'desconocido'): AuthError {
  if (e instanceof AuthError) return e;
  const code = e instanceof FirebaseError ? e.code : '';
  const codigo = CODIGOS[code] ?? porDefecto;
  if (codigo === 'desconocido' && import.meta.env.DEV) console.warn('[auth] código no mapeado:', code || e);
  return new AuthError(codigo, MENSAJE_ERROR[codigo]);
}

/** Evita que una lectura de Firestore sin red deje la interfaz esperando indefinidamente. */
function conLimite<T>(p: Promise<T>, ms = 10000): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new AuthError('red', MENSAJE_ERROR.red)), ms))]);
}

const normalizarCorreo = (c: string | null | undefined) => (c ?? '').trim().toLowerCase();

export class FirebaseAuthService implements AuthService {
  readonly disponible = true;
  private oyentes = new Set<{ cb: (s: Sesion | null) => void; onError?: (e: AuthError) => void }>();
  private ultima: Sesion | null | undefined;
  /** Mientras una operación crea cuenta + perfil, no emitimos sesiones intermedias. */
  private ocupado = 0;
  private pendiente: (VinculacionPendiente & { credencial: AuthCredential }) | null = null;
  private redireccion: Promise<ResultadoAcceso | null>;
  private perfilCache = new Map<string, PerfilDoc | null>();

  constructor() {
    const { auth } = firebase();
    this.redireccion = this.procesarRedireccion();
    onAuthStateChanged(auth, () => {
      if (!this.ocupado) void this.refrescar();
    });
  }

  /* ───────────── sesión ───────────── */

  observar(cb: (s: Sesion | null) => void, onError?: (e: AuthError) => void) {
    const oyente = { cb, onError };
    this.oyentes.add(oyente);
    if (this.ultima !== undefined) cb(this.ultima);
    return () => {
      this.oyentes.delete(oyente);
    };
  }

  private async leerPerfil(uid: string, forzar = false): Promise<PerfilDoc | null> {
    if (!forzar && this.perfilCache.has(uid)) return this.perfilCache.get(uid)!;
    const snap = await conLimite(getDoc(doc(firebase().db, 'usuarios', uid)));
    const perfil = snap.exists() ? (snap.data() as PerfilDoc) : null;
    this.perfilCache.set(uid, perfil);
    return perfil;
  }

  private construirSesion(user: User, perfil: PerfilDoc | null): Sesion {
    const proveedores = user.providerData
      .map((p) => p.providerId as ProveedorId)
      .filter((id) => PROVEEDORES_CONOCIDOS.includes(id));
    return {
      usuarioId: user.uid,
      rol: perfil?.rol ?? null,
      nombre: perfil?.nombre || user.displayName || (user.email ? user.email.split('@')[0] : 'Usuario'),
      nombreProveedor: user.displayName,
      correo: user.email,
      correoVerificado: user.emailVerified,
      proveedores,
      estadoRegistro: perfil?.rol === 'vendedor' ? (perfil.estadoRegistro ?? 'incompleto') : undefined,
      numeroSolicitud: perfil?.numeroSolicitud,
      simulada: false,
    };
  }

  private async refrescar(forzarPerfil = false) {
    const user = firebase().auth.currentUser;
    try {
      if (user) await user.reload().catch(() => undefined);
      const actual = firebase().auth.currentUser;
      const sesion = actual ? this.construirSesion(actual, await this.leerPerfil(actual.uid, forzarPerfil)) : null;
      this.ultima = sesion;
      this.oyentes.forEach((o) => o.cb(sesion));
    } catch (e) {
      const err = normalizarError(e, 'perfil');
      this.oyentes.forEach((o) => o.onError?.(err));
    }
  }

  private async conBloqueo<T>(fn: () => Promise<T>, forzarPerfil = true): Promise<T> {
    this.ocupado++;
    try {
      return await fn();
    } finally {
      this.ocupado--;
      await this.refrescar(forzarPerfil);
    }
  }

  private async escribirPerfil(user: User, datos: Partial<PerfilDoc>) {
    const ref = doc(firebase().db, 'usuarios', user.uid);
    const existente = await this.leerPerfil(user.uid, true);
    const base = existente ? {} : { creadoEn: serverTimestamp() };
    await setDoc(ref, { ...base, ...datos, actualizadoEn: serverTimestamp() }, { merge: true });
    this.perfilCache.delete(user.uid);
  }

  private usuario(): User {
    const u = firebase().auth.currentUser;
    if (!u) throw new AuthError('requiere-login-reciente', MENSAJE_ERROR['requiere-login-reciente']);
    return u;
  }

  /* ───────────── acceso ───────────── */

  private async aplicarVinculacion(user: User): Promise<ProveedorSocial | undefined> {
    const p = this.pendiente;
    if (!p) return undefined;
    this.pendiente = null;
    // Solo se vincula si es la MISMA persona (mismo correo) que intentó entrar con el proveedor.
    if (p.correo && normalizarCorreo(user.email) !== normalizarCorreo(p.correo)) return undefined;
    try {
      await linkWithCredential(user, p.credencial);
      return p.proveedor;
    } catch (e) {
      const err = normalizarError(e);
      if (err.codigo === 'ya-vinculado') return p.proveedor;
      throw err;
    }
  }

  async iniciarConCorreo(correo: string, password: string): Promise<ResultadoAcceso> {
    return this.conBloqueo(async () => {
      try {
        const cred = await signInWithEmailAndPassword(firebase().auth, correo.trim(), password);
        const vinculado = await this.aplicarVinculacion(cred.user);
        return { tipo: 'ok', esNuevo: false, vinculado };
      } catch (e) {
        throw normalizarError(e);
      }
    });
  }

  async crearCuentaConCorreo({ nombre, correo, password, rol }: { nombre: string; correo: string; password: string; rol: Rol }) {
    await this.conBloqueo(async () => {
      let cred: UserCredential;
      try {
        cred = await createUserWithEmailAndPassword(firebase().auth, correo.trim(), password);
      } catch (e) {
        throw normalizarError(e);
      }
      try {
        await updateProfile(cred.user, { displayName: nombre.trim() });
        await this.escribirPerfil(cred.user, {
          rol,
          nombre: nombre.trim(),
          correo: cred.user.email,
          ...(rol === 'vendedor' ? { estadoRegistro: 'incompleto' as const } : {}),
        });
      } catch (e) {
        throw normalizarError(e, 'perfil');
      }
      // La verificación del correo no bloquea el acceso; se informa en "Mi cuenta".
      await sendEmailVerification(cred.user).catch(() => undefined);
    });
  }

  async iniciarConProveedor(proveedor: ProveedorSocial, rolDeseado?: Rol): Promise<ResultadoAcceso> {
    if (rolDeseado) sessionStorage.setItem(CLAVE_ROL, rolDeseado);
    return this.conBloqueo(async () => {
      try {
        const cred = await signInWithPopup(firebase().auth, crearProveedor(proveedor));
        return await this.trasAccesoConProveedor(cred);
      } catch (e) {
        return this.manejarErrorProveedor(e, proveedor, true);
      }
    });
  }

  private async trasAccesoConProveedor(cred: UserCredential): Promise<ResultadoAcceso> {
    const vinculado = await this.aplicarVinculacion(cred.user);
    return { tipo: 'ok', esNuevo: Boolean(getAdditionalUserInfo(cred)?.isNewUser), vinculado };
  }

  private async manejarErrorProveedor(e: unknown, proveedor: ProveedorSocial, permitirRedireccion: boolean): Promise<ResultadoAcceso> {
    if (e instanceof FirebaseError && e.code === 'auth/account-exists-with-different-credential') {
      const credencial = credencialDeError(proveedor, e);
      const correo = (e.customData?.email as string | undefined) ?? null;
      if (credencial) this.pendiente = { credencial, correo, proveedor };
      return { tipo: 'requiere_vinculacion', correo, proveedor };
    }
    if (permitirRedireccion && e instanceof FirebaseError && e.code === 'auth/popup-blocked') {
      sessionStorage.setItem(`${CLAVE_ROL}:proveedor`, proveedor);
      await signInWithRedirect(firebase().auth, crearProveedor(proveedor));
      return { tipo: 'redirigiendo' };
    }
    throw normalizarError(e);
  }

  private async procesarRedireccion(): Promise<ResultadoAcceso | null> {
    const proveedor = sessionStorage.getItem(`${CLAVE_ROL}:proveedor`) as ProveedorSocial | null;
    sessionStorage.removeItem(`${CLAVE_ROL}:proveedor`);
    try {
      const cred = await getRedirectResult(firebase().auth);
      if (!cred) return null;
      return await this.trasAccesoConProveedor(cred);
    } catch (e) {
      if (!proveedor) return null;
      try {
        return await this.manejarErrorProveedor(e, proveedor, false);
      } catch {
        return null;
      }
    }
  }

  resultadoRedireccion() {
    return this.redireccion;
  }

  rolDeseado(): Rol | null {
    const r = sessionStorage.getItem(CLAVE_ROL);
    return r === 'vendedor' || r === 'consumidor' ? r : null;
  }

  vinculacionPendiente(): VinculacionPendiente | null {
    return this.pendiente ? { correo: this.pendiente.correo, proveedor: this.pendiente.proveedor } : null;
  }

  descartarVinculacion() {
    this.pendiente = null;
  }

  async recuperarContrasena(correo: string) {
    try {
      await sendPasswordResetEmail(firebase().auth, correo.trim());
    } catch (e) {
      const err = normalizarError(e);
      // No revelamos si el correo existe o no.
      if (err.codigo === 'credenciales') return;
      throw err;
    }
  }

  /* ───────────── perfil ───────────── */

  async completarPerfil({ rol, nombre }: { rol: Rol; nombre: string }) {
    await this.conBloqueo(async () => {
      const user = this.usuario();
      const existente = await this.leerPerfil(user.uid, true);
      try {
        await this.escribirPerfil(user, {
          rol,
          nombre: nombre.trim(),
          correo: user.email,
          ...(rol === 'vendedor' && existente?.rol !== 'vendedor' ? { estadoRegistro: 'incompleto' as const } : {}),
        });
        if (!user.displayName && nombre.trim()) await updateProfile(user, { displayName: nombre.trim() }).catch(() => undefined);
      } catch (e) {
        throw normalizarError(e, 'perfil');
      }
      sessionStorage.removeItem(CLAVE_ROL);
    });
  }

  async marcarSolicitudEnviada(numero: string) {
    await this.conBloqueo(async () => {
      const user = this.usuario();
      try {
        await this.escribirPerfil(user, { estadoRegistro: 'enviado', numeroSolicitud: numero });
      } catch (e) {
        throw normalizarError(e, 'perfil');
      }
    });
  }

  /* ───────────── gestión de métodos de acceso ───────────── */

  async vincularProveedor(proveedor: ProveedorSocial) {
    await this.conBloqueo(async () => {
      try {
        await linkWithPopup(this.usuario(), crearProveedor(proveedor));
      } catch (e) {
        if (e instanceof FirebaseError && e.code === 'auth/email-already-in-use') {
          throw new AuthError('credencial-en-uso', MENSAJE_ERROR['credencial-en-uso']);
        }
        throw normalizarError(e);
      }
    }, false);
  }

  async desvincularProveedor(id: ProveedorId) {
    await this.conBloqueo(async () => {
      const user = this.usuario();
      if (user.providerData.length <= 1) throw new AuthError('ultimo-metodo', MENSAJE_ERROR['ultimo-metodo']);
      try {
        await unlink(user, id);
      } catch (e) {
        throw normalizarError(e);
      }
    }, false);
  }

  async agregarContrasena(password: string) {
    await this.conBloqueo(async () => {
      const user = this.usuario();
      if (!user.email) throw new AuthError('correo-invalido', 'Tu cuenta no tiene un correo asociado para usar contraseña.');
      try {
        await linkWithCredential(user, EmailAuthProvider.credential(user.email, password));
      } catch (e) {
        // Algunos backends (p. ej. el emulador) rechazan vincular una credencial de correo
        // con el MISMO correo de la cuenta. Establecer la contraseña del usuario actual
        // añade igualmente el método "password" a esta misma cuenta.
        if (e instanceof FirebaseError && e.code === 'auth/email-already-in-use') {
          try {
            await updatePassword(user, password);
            return;
          } catch (e2) {
            throw normalizarError(e2);
          }
        }
        throw normalizarError(e);
      }
    }, false);
  }

  async enviarVerificacionCorreo() {
    try {
      await sendEmailVerification(this.usuario());
    } catch (e) {
      throw normalizarError(e);
    }
  }

  async cerrarSesion() {
    this.pendiente = null;
    sessionStorage.removeItem(CLAVE_ROL);
    this.perfilCache.clear();
    await signOut(firebase().auth);
  }
}
