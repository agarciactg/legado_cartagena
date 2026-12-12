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

/**
 * Posición en el mapa SVG del Malecón y coordenadas GPS centrales por sector.
 * Las claves coinciden con catalogs.ts → sectores[].value.
 * GPS: puntos de referencia reales (OpenStreetMap / appConfig comments).
 */
const SECTORES: Record<string, { mapa: { x: number; y: number }; gps: { lat: number; lng: number } }> = {
  // Claves exactas del catálogo de registro
  'bocagrande':      { mapa: { x: 13, y: 58 }, gps: { lat: 10.3993, lng: -75.5597 } }, // Playa de Bocagrande
  'centro-historico':{ mapa: { x: 31, y: 46 }, gps: { lat: 10.4243, lng: -75.5520 } }, // Plaza de Santo Domingo
  'getsemani':       { mapa: { x: 46, y: 60 }, gps: { lat: 10.4215, lng: -75.5503 } }, // Plaza de la Trinidad
  'malecon-del-mar': { mapa: { x: 67, y: 42 }, gps: { lat: 10.4350, lng: -75.5340 } }, // Malecón del Mar central
  'la-boquilla':     { mapa: { x: 87, y: 38 }, gps: { lat: 10.4600, lng: -75.4940 } }, // La Boquilla
  // Alias por si el backend guarda variantes sin guion
  'centro':          { mapa: { x: 31, y: 46 }, gps: { lat: 10.4243, lng: -75.5520 } },
  'malecon':         { mapa: { x: 67, y: 42 }, gps: { lat: 10.4350, lng: -75.5340 } },
  'boquilla':        { mapa: { x: 87, y: 38 }, gps: { lat: 10.4600, lng: -75.4940 } },
};

function sectorAMapa(sector: string): { x: number; y: number } {
  return SECTORES[sector.toLowerCase()]?.mapa ?? { x: 50, y: 50 };
}

function sectorAGps(sector: string): { lat: number; lng: number } | undefined {
  return SECTORES[sector.toLowerCase()]?.gps;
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
          mapa: sectorAMapa(String(ubic.sector ?? '')),
          coordenadas: (() => {
            const c = ubic.coordenadas as Record<string, unknown> | null | undefined;
            if (c?.lat != null && c?.lng != null) return { lat: Number(c.lat), lng: Number(c.lng) };
            // Fallback: centro del sector declarado durante el registro.
            return sectorAGps(String(ubic.sector ?? ''));
          })(),
          fuente: 'declarada',
        }
      : undefined,
    productos,
    demo: false,
  };
}
