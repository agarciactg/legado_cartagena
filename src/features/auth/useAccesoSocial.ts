/** Lógica compartida del acceso con proveedores (iniciar sesión y crear cuenta). */
import { useEffect, useState } from 'react';
import { AuthError, MENSAJE_ERROR, authService, type ProveedorSocial, type ResultadoAcceso, type Rol, type VinculacionPendiente } from '@/services';

export interface AvisoAcceso {
  tono: 'info' | 'err' | 'warn';
  titulo?: string;
  texto: string;
}

export const NOMBRE_SOCIAL: Record<ProveedorSocial, string> = { google: 'Google', microsoft: 'Microsoft', facebook: 'Facebook' };

export function avisoDeError(e: unknown): AvisoAcceso {
  const err = e instanceof AuthError ? e : new AuthError('desconocido', MENSAJE_ERROR.desconocido);
  if (err.codigo === 'cancelado') return { tono: 'info', texto: err.message };
  return { tono: 'err', titulo: 'No pudimos iniciar tu sesión', texto: err.message };
}

export function useAccesoSocial(rolDeseado?: Rol) {
  const [cargando, setCargando] = useState<ProveedorSocial | null>(null);
  const [aviso, setAviso] = useState<AvisoAcceso | null>(null);
  const [vinculacion, setVinculacion] = useState<VinculacionPendiente | null>(() => authService.vinculacionPendiente());
  const [vinculado, setVinculado] = useState<ProveedorSocial | null>(null);

  const procesar = (r: ResultadoAcceso | null) => {
    if (!r) return;
    if (r.tipo === 'requiere_vinculacion') {
      setVinculacion({ correo: r.correo, proveedor: r.proveedor });
    } else if (r.tipo === 'ok' && r.vinculado) {
      setVinculado(r.vinculado);
      setVinculacion(null);
    }
  };

  // Vuelta desde la página del proveedor (cuando el navegador bloqueó la ventana emergente).
  useEffect(() => {
    let vivo = true;
    authService
      .resultadoRedireccion()
      .then((r) => vivo && procesar(r))
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, []);

  async function entrar(p: ProveedorSocial) {
    setCargando(p);
    setAviso(null);
    try {
      procesar(await authService.iniciarConProveedor(p, rolDeseado));
    } catch (e) {
      setAviso(avisoDeError(e));
    } finally {
      setCargando(null);
    }
  }

  function descartarVinculacion() {
    authService.descartarVinculacion();
    setVinculacion(null);
  }

  return { entrar, cargando, aviso, setAviso, vinculacion, descartarVinculacion, vinculado, procesar };
}
