import { useEffect, useState } from 'react';
import { vendorDirectory } from '@/services';
import type { VendedorPublico } from './types';

/** Carga del directorio público con estados de carga y error. */
export function useVendedores() {
  const [datos, setDatos] = useState<VendedorPublico[] | null>(null);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    let vivo = true;
    setError(false);
    vendorDirectory
      .listar()
      .then((v) => vivo && setDatos(v))
      .catch(() => vivo && setError(true));
    return () => {
      vivo = false;
    };
  }, [intento]);
  return { vendedores: datos, cargando: datos === null && !error, error, reintentar: () => setIntento((i) => i + 1) };
}

export function useVendedor(id: string | undefined) {
  const [estado, setEstado] = useState<{ cargando: boolean; vendedor: VendedorPublico | null }>({ cargando: true, vendedor: null });
  useEffect(() => {
    let vivo = true;
    setEstado({ cargando: true, vendedor: null });
    (id ? vendorDirectory.obtenerPorId(id) : Promise.resolve(null))
      .then((v) => vivo && setEstado({ cargando: false, vendedor: v }))
      .catch(() => vivo && setEstado({ cargando: false, vendedor: null }));
    return () => {
      vivo = false;
    };
  }, [id]);
  return estado;
}
