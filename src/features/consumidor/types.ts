/** Modelo PÚBLICO de un vendedor (lo que puede ver un consumidor sin cuenta). */

export type EstadoVerificacion = 'verificado' | 'pendiente';

export interface UbicacionVendedor {
  sector: string;
  /** Posición en el mapa ilustrativo (porcentaje). Se reemplaza por lat/lng al integrar un mapa real. */
  mapa: { x: number; y: number };
  /** Coordenadas para Google Maps (WGS84). En la capa demo son puntos ficticios aproximados. */
  coordenadas?: { lat: number; lng: number };
  /**
   * Origen del dato. Hoy solo existe "declarada" (lo que el vendedor indicó al registrarse).
   * "gps" queda reservado para una futura actualización autorizada desde el dispositivo del vendedor.
   */
  fuente: 'declarada' | 'gps';
  actualizadaEn?: string;
}

export interface ProductoPublico {
  nombre: string;
  descripcion?: string;
}

export interface VendedorPublico {
  id: string;
  /** Código impreso en el QR del vendedor. */
  codigo: string;
  nombreComercial: string;
  categoria: string;
  tipoPuesto: string;
  descripcion: string;
  verificacion: {
    estado: EstadoVerificacion;
    entidad?: string;
    fecha?: string;
  };
  ubicacion?: UbicacionVendedor;
  productos: ProductoPublico[];
  /** true si el registro viene de la capa de demostración (no es un vendedor real). */
  demo: boolean;
}
