/**
 * Sesión de la aplicación. Separa los accesos:
 * - Consumidores: no necesitan sesión (rutas /explorar abiertas).
 * - Vendedores: el panel exige una sesión con rol "vendedor".
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { authService, type Rol, type Sesion } from '@/services';

interface SessionValue {
  cargando: boolean;
  sesion: Sesion | null;
  simularVendedor: () => void;
  cerrarSesion: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [sesion, setSesion] = useState<Sesion | null>(null);

  useEffect(() => {
    let vivo = true;
    authService.obtenerSesion().then((s) => {
      if (!vivo) return;
      setSesion(s);
      setCargando(false);
    });
    return () => {
      vivo = false;
    };
  }, []);

  const simularVendedor = useCallback(() => setSesion(authService.simularSesionVendedor()), []);
  const cerrarSesion = useCallback(async () => {
    await authService.cerrarSesion();
    setSesion(null);
  }, []);

  return <SessionContext.Provider value={{ cargando, sesion, simularVendedor, cerrarSesion }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de <SessionProvider>');
  return ctx;
}

/** Protege rutas por rol. Sin sesión válida redirige a la entrada correspondiente. */
export function RequireRole({ rol, redirect, children }: { rol: Rol; redirect: string; children: ReactNode }) {
  const { cargando, sesion } = useSession();
  const location = useLocation();
  if (cargando) return <p className="loading-line"><span className="spinner spinner--dark" aria-hidden="true" /> Comprobando tu sesión…</p>;
  if (sesion?.rol !== rol) return <Navigate to={redirect} replace state={{ desde: location.pathname }} />;
  return <>{children}</>;
}
