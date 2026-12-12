/**
 * Contratos de servicios. La app solo depende de estas interfaces:
 * para conectar un backend real basta con implementarlas y registrarlas en `services/index.ts`.
 */
import type { AnalisisDocumento, EstadoSolicitud, LadoCarnet, RegistroDraft } from '@/features/registro/types';

/** Datos que se envían al backend: sin `confirmarPassword` y sin vistas previas locales. */
export interface SolicitudPayload {
  /** Con cuenta creada (Firebase) la contraseña NO viaja: se identifica con `cuentaId`. */
  personal: Omit<RegistroDraft['personal'], 'confirmarPassword' | 'password'> & { password?: string };
  /** Identificador de la cuenta autenticada del vendedor (uid), si existe. */
  cuentaId?: string;
  comercial: RegistroDraft['comercial'];
  ubicacion: RegistroDraft['ubicacion'];
  documentos: {
    sinCarnet: boolean;
    situacion: string;
    frontalId?: string;
    posteriorId?: string;
  };
  aceptaTerminos: true;
  aceptaDatos: true;
}

export interface RespuestaEnvio {
  numero: string;
  estado: EstadoSolicitud;
  revisionManual: boolean;
}

export interface RegistroService {
  enviarSolicitud(payload: SolicitudPayload): Promise<RespuestaEnvio>;
  obtenerEstado(numero: string): Promise<EstadoSolicitud>;
}

export interface DocumentService {
  subir(file: File, lado: LadoCarnet, onProgress: (pct: number) => void): Promise<{ id: string }>;
  analizar(id: string): Promise<AnalisisDocumento>;
}

/** Error esperable al procesar una imagen (no se pudo abrir, formato inválido…). */
export class DocumentoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DocumentoError';
  }
}
