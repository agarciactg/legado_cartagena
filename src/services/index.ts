/**
 * Punto único de acceso a servicios. Selecciona la implementación con VITE_USE_MOCKS.
 * Para conectar un backend real: implementa `RegistroService` / `DocumentService`
 * (p. ej. con fetch a la API) y devuélvelos aquí cuando useMocks sea false.
 */
import { appConfig } from '@/config/appConfig';
import { MockDocumentService } from './mockDocumentService';
import { MockRegistroService } from './mockRegistroService';
import type { DocumentService, RegistroService } from './types';
import { EmptyVendorDirectory, MockVendorDirectory, type VendorDirectoryService } from './vendorDirectory';
import { MockAuthService } from './auth';

const sinBackend = (): never => {
  throw new Error('Backend no configurado: activa VITE_USE_MOCKS=true o conecta una implementación real.');
};

const registroNoConfigurado: RegistroService = { enviarSolicitud: async () => sinBackend(), obtenerEstado: async () => sinBackend() };
const documentosNoConfigurado: DocumentService = { subir: async () => sinBackend(), analizar: async () => sinBackend() };

export const registroService: RegistroService = appConfig.useMocks ? new MockRegistroService() : registroNoConfigurado;
export const documentService: DocumentService = appConfig.useMocks ? new MockDocumentService() : documentosNoConfigurado;
export const usandoServiciosSimulados = appConfig.useMocks;

/** Directorio público de vendedores (consumidores). */
export const vendorDirectory: VendorDirectoryService = appConfig.useMocks ? new MockVendorDirectory() : new EmptyVendorDirectory();

/** Autenticación de vendedores: pendiente de backend (hoy nunca hay sesión real). */
export const authService = new MockAuthService();

export * from './types';
export type { VendorDirectoryService, FiltroVendedores } from './vendorDirectory';
export type { AuthService, Sesion, Rol } from './auth';
