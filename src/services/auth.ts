/**
 * Autenticación. El servicio real (cuentas de vendedor) está PENDIENTE de backend.
 * Los consumidores no necesitan cuenta: no existe sesión de consumidor.
 */
export type Rol = 'vendedor';

export interface Sesion {
  usuarioId: string;
  rol: Rol;
  nombre: string;
  /** true si la sesión fue creada con el control de demostración. */
  simulada: boolean;
}

export interface AuthService {
  obtenerSesion(): Promise<Sesion | null>;
  cerrarSesion(): Promise<void>;
}

/** Sin backend no hay sesiones reales. Solo en desarrollo se puede simular una (en memoria). */
export class MockAuthService implements AuthService {
  private sesion: Sesion | null = null;

  async obtenerSesion() {
    return this.sesion;
  }
  async cerrarSesion() {
    this.sesion = null;
  }
  /** SOLO DESARROLLO: permite probar el camino "vendedor autenticado". */
  simularSesionVendedor(): Sesion {
    this.sesion = { usuarioId: 'demo-vendedor', rol: 'vendedor', nombre: 'Vendedor de prueba', simulada: true };
    return this.sesion;
  }
}
