/**
 * Sesión de la aplicación y permisos por tipo de usuario.
 * - Consumidores: /explorar es libre (invitados sin cuenta). Con cuenta ven su nombre y "Mi cuenta".
 * - Vendedores: el panel exige sesión con rol "vendedor". El acceso con proveedor
 *   NO sustituye el registro comercial de 5 pasos (estadoRegistro lo controla).
 * - Cuenta sin perfil (recién creada con un proveedor) → /completar-perfil.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Alert } from '@/components/Feedback';
import { Button } from '@/components/Button';
import { authService, type AuthError, type Rol, type Sesion } from '@/services';

interface SessionValue {
  cargando: boolean;
  sesion: Sesion | null;
  /** Error al leer el perfil (p. ej. sin conexión). La sesión de Firebase puede seguir activa. */
  error: AuthError | null;
  reintentar: () => void;
  /** Solo en desarrollo y sin autenticación real. */
  simularVendedor?: () => void;
  cerrarSesion: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [error, setError] = useState<AuthError | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(
    () =>
      authService.observar(
        (s) => {
          setSesion(s);
          setError(null);
          setCargando(false);
        },
        (e) => {
          setError(e);
          setCargando(false);
        },
      ),
    [intento],
  );

  const reintentar = useCallback(() => {
    setCargando(true);
    setIntento((i) => i + 1);
  }, []);
  const simular = authService.simularSesionVendedor?.bind(authService);
  const simularVendedor = simular ? () => setSesion(simular()) : undefined;
  const cerrarSesion = useCallback(async () => {
    await authService.cerrarSesion();
    setSesion(null);
  }, []);

  return (
    <SessionContext.Provider value={{ cargando, sesion, error, reintentar, simularVendedor, cerrarSesion }}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de <SessionProvider>');
  return ctx;
}

export function CargandoSesion() {
  return (
    <p className="loading-line">
      <span className="spinner spinner--dark" aria-hidden="true" /> Comprobando tu sesión…
    </p>
  );
}

function ErrorSesion() {
  const { error, reintentar } = useSession();
  return (
    <Alert tone="err" title="No pudimos comprobar tu cuenta" role="alert">
      <p>{error?.message}</p>
      <Button size="sm" variant="ghost" icon="refresh" onClick={reintentar}>Reintentar</Button>
    </Alert>
  );
}

/**
 * Protege rutas por rol. Sin sesión → `redirect` (recordando a dónde quería ir).
 * Con cuenta pero sin perfil → completar perfil.
 */
export function RequireRole({ rol, redirect, children }: { rol: Rol | 'cualquiera'; redirect: string; children: ReactNode }) {
  const { cargando, sesion, error } = useSession();
  const location = useLocation();
  if (cargando) return <CargandoSesion />;
  if (error) return <ErrorSesion />;
  if (!sesion) {
    const sep = redirect.includes('?') ? '&' : '?';
    return <Navigate to={`${redirect}${redirect.startsWith('/iniciar-sesion') ? `${sep}volver=${encodeURIComponent(location.pathname)}` : ''}`} replace state={{ desde: location.pathname }} />;
  }
  if (!sesion.rol) return <Navigate to="/completar-perfil" replace />;
  if (rol !== 'cualquiera' && sesion.rol !== rol) return <Navigate to={sesion.rol === 'vendedor' ? '/vendedor/panel' : '/explorar'} replace />;
  return <>{children}</>;
}

/** true si hay una cuenta real (no simulada): el registro no vuelve a pedir contraseña. */
export function useConCuenta() {
  const { sesion } = useSession();
  return Boolean(sesion && !sesion.simulada);
}
