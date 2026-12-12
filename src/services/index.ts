/**
 * Punto único de acceso a servicios.
 *
 * VITE_USE_MOCKS=true  → servicios simulados (sin backend, por defecto en dev)
 * VITE_USE_MOCKS=false → servicios HTTP reales contra VITE_API_URL (por defecto '/api/v1')
 *
 * En desarrollo Vite hace proxy de /api/v1 → localhost:8000 (vite.config.ts → server.proxy).
 * En producción basta con que el servidor sirva /api/v1 en el mismo origen, o cambiar
 * VITE_API_URL a la URL completa del backend si está en un dominio diferente.
 */
import { appConfig, authConfigurada } from '@/config/appConfig';
import { MockDocumentService } from './mockDocumentService';
import { MockRegistroService } from './mockRegistroService';
import { HttpDocumentService } from './httpDocumentService';
import { HttpRegistroService } from './httpRegistroService';
import { HttpVendorDirectory } from './httpVendorDirectory';
import { HttpAuthService } from './httpAuthService';
import type { DocumentService, RegistroService } from './types';
import { MockVendorDirectory, type VendorDirectoryService } from './vendorDirectory';
import { AuthError, AuthNoConfigurada, MENSAJE_ERROR, type AuthService, type ProveedorId, type ProveedorSocial, type Rol, type Sesion } from './auth';
import type { PosicionGps, VendorLocationService } from './ubicacion';

export const registroService: RegistroService = appConfig.useMocks
  ? new MockRegistroService()
  : new HttpRegistroService();

export const documentService: DocumentService = appConfig.useMocks
  ? new MockDocumentService()
  : new HttpDocumentService();

export const usandoServiciosSimulados = appConfig.useMocks;

/** Directorio público de vendedores (consumidores). */
export const vendorDirectory: VendorDirectoryService = appConfig.useMocks
  ? new MockVendorDirectory()
  : new HttpVendorDirectory();

/**
 * Autenticación (vendedores y consumidores). Con un proyecto de Firebase configurado
 * se usa Firebase Authentication; el SDK se descarga bajo demanda. Sin configuración
 * no hay sesiones reales (la interfaz lo indica).
 */
class AuthPerezosa implements AuthService {
  readonly disponible = true;
  private impl: AuthService | null = null;
  private carga: Promise<AuthService> | null = null;

  private cargar() {
    return (this.carga ??= import('./firebase/authFirebase').then((m) => (this.impl = new m.FirebaseAuthService())));
  }
  private async usar<T>(fn: (s: AuthService) => Promise<T>): Promise<T> {
    let s: AuthService;
    try {
      s = await this.cargar();
    } catch {
      throw new AuthError('red', MENSAJE_ERROR.red);
    }
    return fn(s);
  }

  observar(cb: (s: Sesion | null) => void, onError?: (e: AuthError) => void) {
    let cancelar: (() => void) | null = null;
    let activo = true;
    this.cargar()
      .then((s) => {
        if (activo) cancelar = s.observar(cb, onError);
      })
      .catch(() => onError?.(new AuthError('red', MENSAJE_ERROR.red)));
    return () => {
      activo = false;
      cancelar?.();
    };
  }
  iniciarConCorreo(correo: string, password: string) {
    return this.usar((s) => s.iniciarConCorreo(correo, password));
  }
  crearCuentaConCorreo(datos: Parameters<AuthService['crearCuentaConCorreo']>[0]) {
    return this.usar((s) => s.crearCuentaConCorreo(datos));
  }
  iniciarConProveedor(p: ProveedorSocial, rol?: Rol) {
    return this.usar((s) => s.iniciarConProveedor(p, rol));
  }
  resultadoRedireccion() {
    return this.usar((s) => s.resultadoRedireccion());
  }
  // Lecturas síncronas: el SDK ya está cargado desde que SessionProvider empieza a observar.
  rolDeseado() {
    return this.impl?.rolDeseado() ?? null;
  }
  vinculacionPendiente() {
    return this.impl?.vinculacionPendiente() ?? null;
  }
  descartarVinculacion() {
    this.impl?.descartarVinculacion();
  }
  recuperarContrasena(correo: string) {
    return this.usar((s) => s.recuperarContrasena(correo));
  }
  completarPerfil(datos: { rol: Rol; nombre: string }) {
    return this.usar((s) => s.completarPerfil(datos));
  }
  marcarSolicitudEnviada(numero: string) {
    return this.usar((s) => s.marcarSolicitudEnviada(numero));
  }
  vincularProveedor(p: ProveedorSocial) {
    return this.usar((s) => s.vincularProveedor(p));
  }
  desvincularProveedor(id: ProveedorId) {
    return this.usar((s) => s.desvincularProveedor(id));
  }
  agregarContrasena(password: string) {
    return this.usar((s) => s.agregarContrasena(password));
  }
  enviarVerificacionCorreo() {
    return this.usar((s) => s.enviarVerificacionCorreo());
  }
  cerrarSesion() {
    return this.usar((s) => s.cerrarSesion());
  }
}

/** Ubicación GPS del vendedor: solo con autenticación real (Firestore). */
class UbicacionPerezosa implements VendorLocationService {
  readonly disponible = true;
  private carga: Promise<VendorLocationService> | null = null;
  private cargar() {
    return (this.carga ??= import('./firebase/ubicacionFirebase').then((m) => new m.FirebaseVendorLocation()));
  }
  async actualizar(pos: PosicionGps) {
    return (await this.cargar()).actualizar(pos);
  }
  async leerUltima() {
    return (await this.cargar()).leerUltima();
  }
}

const ubicacionNoDisponible: VendorLocationService = {
  disponible: false,
  actualizar: async () => {
    throw new AuthError('no-configurado', MENSAJE_ERROR['no-configurado']);
  },
  leerUltima: async () => null,
};

// Con VITE_USE_MOCKS=false usamos el backend FastAPI para auth (sin Firebase).
// Con Firebase configurado y mocks activos se mantiene la implementación perezosa.
export const authService: AuthService = !appConfig.useMocks
  ? new HttpAuthService()
  : authConfigurada
    ? new AuthPerezosa()
    : new AuthNoConfigurada();

export const vendorLocation: VendorLocationService = authConfigurada && appConfig.useMocks
  ? new UbicacionPerezosa()
  : ubicacionNoDisponible;
export const autenticacionReal = authConfigurada;

export * from './types';
export type { VendorDirectoryService, FiltroVendedores } from './vendorDirectory';
export * from './auth';
export * from './ubicacion';
