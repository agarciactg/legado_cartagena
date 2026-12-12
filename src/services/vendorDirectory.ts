/**
 * Directorio público de vendedores (consulta para consumidores).
 * Contrato listo para la API real; mientras no exista, se usa una capa de
 * DEMOSTRACIÓN con vendedores FICTICIOS, marcados con `demo: true`.
 */
import type { EstadoVerificacion, VendedorPublico } from '@/features/consumidor/types';

export interface FiltroVendedores {
  verificacion?: EstadoVerificacion;
}

export interface VendorDirectoryService {
  listar(filtro?: FiltroVendedores): Promise<VendedorPublico[]>;
  obtenerPorId(id: string): Promise<VendedorPublico | null>;
  /** Resuelve el código leído de un QR. */
  obtenerPorCodigo(codigo: string): Promise<VendedorPublico | null>;
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/*
 * ⚠️ DATOS FICTICIOS. No representan vendedores, ubicaciones ni verificaciones reales.
 * Regla: ningún vendedor de demostración se muestra como verificado (todos "pendiente").
 * Coordenadas: puntos de DEMOSTRACIÓN sobre la Av. Santander (Las Tenazas → Marbella),
 * solo para ubicar los marcadores de ejemplo en el mapa.
 */
const DEMO: VendedorPublico[] = [
  {
    id: 'demo-1', codigo: 'MAV-0001', nombreComercial: 'Frutas La Morena', categoria: 'alimentos', tipoPuesto: 'carrito',
    descripcion: 'Frutas picadas, jugos naturales y agua de coco bien fría.',
    verificacion: { estado: 'pendiente' },
    ubicacion: { sector: 'zona-norte', mapa: { x: 17, y: 45 }, coordenadas: { lat: 10.43345, lng: -75.54262 }, fuente: 'declarada' },
    productos: [{ nombre: 'Vaso de frutas', descripcion: 'Mango, piña, papaya y sandía' }, { nombre: 'Agua de coco' }, { nombre: 'Jugo natural', descripcion: 'Maracuyá, lulo o mora' }],
    demo: true,
  },
  {
    id: 'demo-2', codigo: 'MAV-0002', nombreComercial: 'Artesanías Doña Ana', categoria: 'artesanias', tipoPuesto: 'mesa',
    descripcion: 'Mochilas tejidas, sombreros y recuerdos hechos a mano.',
    verificacion: { estado: 'pendiente' },
    ubicacion: { sector: 'zona-norte', mapa: { x: 31, y: 52 }, coordenadas: { lat: 10.43452, lng: -75.54048 }, fuente: 'declarada' },
    productos: [{ nombre: 'Mochila tejida' }, { nombre: 'Sombrero' }, { nombre: 'Llaveros y manillas' }],
    demo: true,
  },
  {
    id: 'demo-3', codigo: 'MAV-0003', nombreComercial: 'Cocadas del Caribe', categoria: 'alimentos', tipoPuesto: 'a-pie',
    descripcion: 'Dulces típicos: cocadas, alegrías y caballitos.',
    verificacion: { estado: 'pendiente' },
    ubicacion: { sector: 'zona-centro', mapa: { x: 46, y: 58 }, coordenadas: { lat: 10.43601, lng: -75.53735 }, fuente: 'declarada' },
    productos: [],
    demo: true,
  },
  {
    id: 'demo-4', codigo: 'MAV-0004', nombreComercial: 'Sol y Gafas', categoria: 'accesorios', tipoPuesto: 'kiosco',
    descripcion: 'Gafas de sol, gorras y bisutería.',
    verificacion: { estado: 'pendiente' },
    ubicacion: { sector: 'zona-centro', mapa: { x: 58, y: 63 }, coordenadas: { lat: 10.43722, lng: -75.53352 }, fuente: 'declarada' },
    productos: [{ nombre: 'Gafas de sol' }, { nombre: 'Gorras' }],
    demo: true,
  },
  {
    id: 'demo-5', codigo: 'MAV-0005', nombreComercial: 'Fotos al Atardecer', categoria: 'servicios', tipoPuesto: 'a-pie',
    descripcion: 'Fotografía de recuerdo con el mar de fondo, impresa al momento.',
    verificacion: { estado: 'pendiente' },
    ubicacion: { sector: 'zona-sur', mapa: { x: 73, y: 61 }, coordenadas: { lat: 10.43905, lng: -75.53118 }, fuente: 'declarada' },
    productos: [{ nombre: 'Foto impresa', descripcion: 'Tamaño postal' }, { nombre: 'Foto digital', descripcion: 'Enviada por mensaje' }],
    demo: true,
  },
  {
    id: 'demo-6', codigo: 'MAV-0006', nombreComercial: 'Raspao El Faro', categoria: 'alimentos', tipoPuesto: 'carrito',
    descripcion: 'Raspao de frutas con leche condensada.',
    verificacion: { estado: 'pendiente' },
    ubicacion: { sector: 'zona-sur', mapa: { x: 86, y: 56 }, coordenadas: { lat: 10.4409, lng: -75.52842 }, fuente: 'declarada' },
    productos: [{ nombre: 'Raspao sencillo' }, { nombre: 'Raspao especial', descripcion: 'Con fruta picada' }],
    demo: true,
  },
];

export class MockVendorDirectory implements VendorDirectoryService {
  async listar(filtro: FiltroVendedores = {}) {
    await espera(350);
    return DEMO.filter((v) => !filtro.verificacion || v.verificacion.estado === filtro.verificacion);
  }
  async obtenerPorId(id: string) {
    await espera(300);
    return DEMO.find((v) => v.id === id) ?? null;
  }
  async obtenerPorCodigo(codigo: string) {
    await espera(400);
    return DEMO.find((v) => v.codigo === codigo.toUpperCase()) ?? null;
  }
}

/** Sin backend y sin modo demostración: directorio vacío (nunca datos inventados). */
export class EmptyVendorDirectory implements VendorDirectoryService {
  async listar() {
    return [];
  }
  async obtenerPorId() {
    return null;
  }
  async obtenerPorCodigo() {
    return null;
  }
}
