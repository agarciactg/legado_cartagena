/**
 * Ubicación GPS del vendedor (PREPARACIÓN).
 *
 * El vendedor, desde su panel y solo cuando pulsa el botón, comparte su posición
 * actual. Se guarda de forma PRIVADA (ubicacionesVendedor/{uid}); el mapa público
 * seguirá mostrando la ubicación declarada hasta que un backend autorizado publique
 * posiciones de vendedores aprobados. No hay seguimiento en segundo plano.
 */
export interface PosicionGps {
  lat: number;
  lng: number;
  /** Radio de precisión informado por el dispositivo, en metros. */
  precisionM: number;
}

export interface UbicacionGuardada extends PosicionGps {
  actualizadaEn: Date | null;
}

export interface VendorLocationService {
  readonly disponible: boolean;
  actualizar(pos: PosicionGps): Promise<void>;
  leerUltima(): Promise<UbicacionGuardada | null>;
}

export type ErrorGeolocalizacion = 'no-soportado' | 'denegado' | 'no-disponible' | 'tiempo' | 'inseguro';

export const MENSAJE_GEO: Record<ErrorGeolocalizacion, string> = {
  'no-soportado': 'Tu navegador no permite obtener la ubicación.',
  denegado: 'No diste permiso para usar tu ubicación. Puedes activarlo en los ajustes del navegador.',
  'no-disponible': 'No pudimos determinar tu ubicación. Revisa que el GPS esté activo.',
  tiempo: 'La ubicación tardó demasiado. Inténtalo de nuevo al aire libre.',
  inseguro: 'La ubicación solo funciona en una conexión segura (https).',
};

/** Pide la posición actual UNA vez (siempre por acción de la persona). */
export function obtenerPosicionActual(): Promise<PosicionGps> {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext) return reject('inseguro' satisfies ErrorGeolocalizacion);
    if (!('geolocation' in navigator)) return reject('no-soportado' satisfies ErrorGeolocalizacion);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, precisionM: Math.round(p.coords.accuracy) }),
      (e) => reject((e.code === e.PERMISSION_DENIED ? 'denegado' : e.code === e.TIMEOUT ? 'tiempo' : 'no-disponible') satisfies ErrorGeolocalizacion),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  });
}

/** Límites aceptados (Cartagena). Coinciden con firestore.rules. */
export const LIMITES_CARTAGENA = { latMin: 10.3, latMax: 10.6, lngMin: -75.65, lngMax: -75.4 };
export const dentroDeCartagena = (p: { lat: number; lng: number }) =>
  p.lat > LIMITES_CARTAGENA.latMin && p.lat < LIMITES_CARTAGENA.latMax && p.lng > LIMITES_CARTAGENA.lngMin && p.lng < LIMITES_CARTAGENA.lngMax;
