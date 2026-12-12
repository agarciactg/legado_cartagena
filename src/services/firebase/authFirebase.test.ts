/**
 * Vinculación de cuentas (sin duplicados) con el SDK de Firebase simulado.
 * Cubre el caso que el emulador no reproduce: el proveedor entrega un correo NO
 * verificado que ya tiene cuenta con otro método → auth/account-exists-with-different-credential.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FirebaseError } from 'firebase/app';

const credencialFacebook = { providerId: 'facebook.com', marca: 'pendiente' };

vi.mock('./app', () => ({ firebase: () => ({ auth: { currentUser: null }, db: {} }) }));
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(() => ({})),
  getDoc: vi.fn(async () => ({ exists: () => false })),
  setDoc: vi.fn(async () => undefined),
  serverTimestamp: vi.fn(() => 'ts'),
}));
vi.mock('firebase/auth', () => {
  class Proveedor {
    setCustomParameters() {}
    addScope() {}
  }
  return {
    GoogleAuthProvider: class extends Proveedor { static credentialFromError = vi.fn(() => null); },
    FacebookAuthProvider: class extends Proveedor { static credentialFromError = vi.fn(() => credencialFacebook); },
    OAuthProvider: class extends Proveedor { static credentialFromError = vi.fn(() => null); },
    EmailAuthProvider: { credential: vi.fn() },
    onAuthStateChanged: vi.fn(() => () => undefined),
    getRedirectResult: vi.fn(async () => null),
    signInWithPopup: vi.fn(),
    signInWithRedirect: vi.fn(),
    signInWithEmailAndPassword: vi.fn(),
    linkWithCredential: vi.fn(async () => ({})),
    getAdditionalUserInfo: vi.fn(() => ({ isNewUser: false })),
    createUserWithEmailAndPassword: vi.fn(),
    linkWithPopup: vi.fn(),
    sendEmailVerification: vi.fn(),
    sendPasswordResetEmail: vi.fn(),
    signOut: vi.fn(),
    unlink: vi.fn(),
    updatePassword: vi.fn(),
    updateProfile: vi.fn(),
  };
});

import * as fa from 'firebase/auth';
import { FirebaseAuthService } from './authFirebase';

const errorCuentaExistente = (email: string) =>
  new FirebaseError('auth/account-exists-with-different-credential', 'existe', { email });

describe('FirebaseAuthService · vinculación de cuentas', () => {
  beforeEach(() => vi.clearAllMocks());

  it('pide entrar con el método anterior y luego vincula el proveedor a la MISMA cuenta', async () => {
    const s = new FirebaseAuthService();
    vi.mocked(fa.signInWithPopup).mockRejectedValueOnce(errorCuentaExistente('carlos@correo.com'));
    const r = await s.iniciarConProveedor('facebook');
    expect(r).toEqual({ tipo: 'requiere_vinculacion', correo: 'carlos@correo.com', proveedor: 'facebook' });
    expect(s.vinculacionPendiente()).toEqual({ correo: 'carlos@correo.com', proveedor: 'facebook' });

    const user = { email: 'Carlos@Correo.com' };
    vi.mocked(fa.signInWithEmailAndPassword).mockResolvedValueOnce({ user } as never);
    const acceso = await s.iniciarConCorreo('carlos@correo.com', 'Malecon2026');
    expect(fa.linkWithCredential).toHaveBeenCalledWith(user, credencialFacebook);
    expect(acceso).toEqual({ tipo: 'ok', esNuevo: false, vinculado: 'facebook' });
    expect(s.vinculacionPendiente()).toBeNull();
  });

  it('no vincula si entra otra persona (correo distinto)', async () => {
    const s = new FirebaseAuthService();
    vi.mocked(fa.signInWithPopup).mockRejectedValueOnce(errorCuentaExistente('carlos@correo.com'));
    await s.iniciarConProveedor('facebook');
    vi.mocked(fa.signInWithEmailAndPassword).mockResolvedValueOnce({ user: { email: 'otra@correo.com' } } as never);
    const acceso = await s.iniciarConCorreo('otra@correo.com', 'Malecon2026');
    expect(fa.linkWithCredential).not.toHaveBeenCalled();
    expect(acceso).toEqual({ tipo: 'ok', esNuevo: false, vinculado: undefined });
  });

  it('la credencial pendiente solo vive en memoria y se puede descartar', async () => {
    const s = new FirebaseAuthService();
    vi.mocked(fa.signInWithPopup).mockRejectedValueOnce(errorCuentaExistente('a@b.co'));
    await s.iniciarConProveedor('facebook');
    expect(JSON.stringify(sessionStorage)).not.toContain('pendiente');
    s.descartarVinculacion();
    expect(s.vinculacionPendiente()).toBeNull();
  });

  it('normaliza cancelaciones y ventanas bloqueadas', async () => {
    const s = new FirebaseAuthService();
    vi.mocked(fa.signInWithPopup).mockRejectedValueOnce(new FirebaseError('auth/popup-closed-by-user', 'x'));
    await expect(s.iniciarConProveedor('google')).rejects.toMatchObject({ codigo: 'cancelado' });
    // Ventana bloqueada → se continúa por redirección a la página del proveedor.
    vi.mocked(fa.signInWithPopup).mockRejectedValueOnce(new FirebaseError('auth/popup-blocked', 'x'));
    await expect(s.iniciarConProveedor('microsoft', 'vendedor')).resolves.toEqual({ tipo: 'redirigiendo' });
    expect(fa.signInWithRedirect).toHaveBeenCalled();
    expect(s.rolDeseado()).toBe('vendedor');
  });

  it('las credenciales incorrectas no revelan si el correo existe', async () => {
    const s = new FirebaseAuthService();
    vi.mocked(fa.signInWithEmailAndPassword).mockRejectedValueOnce(new FirebaseError('auth/invalid-credential', 'x'));
    await expect(s.iniciarConCorreo('x@y.co', 'mala')).rejects.toMatchObject({ codigo: 'credenciales', message: 'El correo o la contraseña no son correctos.' });
  });
});
