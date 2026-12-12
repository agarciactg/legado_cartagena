import { appConfig } from '@/config/appConfig';
import type { VendedorPublico } from '@/features/consumidor/types';
import type { FiltroVendedores, VendorDirectoryService } from './vendorDirectory';

export class HttpVendorDirectory implements VendorDirectoryService {
  private base = appConfig.apiUrl;

  async listar(filtro: FiltroVendedores = {}): Promise<VendedorPublico[]> {
    const params = new URLSearchParams();
    if (filtro.verificacion) params.set('verificacion', filtro.verificacion);
    params.set('por_pagina', '100');

    const res = await fetch(`${this.base}/vendedores?${params}`);
    if (!res.ok) return [];

    const data = await res.json();
    return (data.vendedores ?? []).map(mapear);
  }

  async obtenerPorId(id: string): Promise<VendedorPublico | null> {
    const res = await fetch(`${this.base}/vendedores/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    return mapear(await res.json());
  }

  async obtenerPorCodigo(codigo: string): Promise<VendedorPublico | null> {
    const res = await fetch(`${this.base}/vendedores/codigo/${encodeURIComponent(codigo.toUpperCase())}`);
    if (!res.ok) return null;
    return mapear(await res.json());
  }
}

function mapear(v: Record<string, unknown>): VendedorPublico {
  const verif = (v.verificacion ?? {}) as Record<string, unknown>;
  const ubic = (v.ubicacion ?? null) as Record<string, unknown> | null;
  const productos = ((v.productos ?? []) as Record<string, unknown>[]).map((p) => ({
    nombre: String(p.nombre ?? ''),
    descripcion: p.descripcion != null ? String(p.descripcion) : undefined,
  }));

  return {
    id: String(v.id ?? ''),
    codigo: String(v.codigo ?? ''),
    nombreComercial: String(v.nombre_comercial ?? ''),
    categoria: String(v.categoria ?? ''),
    tipoPuesto: String(v.tipo_puesto ?? ''),
    descripcion: String(v.descripcion ?? ''),
    verificacion: {
      estado: (verif.estado as 'verificado' | 'pendiente') ?? 'pendiente',
      entidad: verif.entidad != null ? String(verif.entidad) : undefined,
      fecha: verif.fecha != null ? String(verif.fecha) : undefined,
    },
    ubicacion: ubic
      ? {
          sector: String(ubic.sector ?? ''),
          mapa: { x: 50, y: 50 },
          coordenadas: ubic.lat != null && ubic.lng != null
            ? { lat: Number(ubic.lat), lng: Number(ubic.lng) }
            : undefined,
          fuente: 'declarada',
        }
      : undefined,
    productos,
    demo: false,
  };
}
