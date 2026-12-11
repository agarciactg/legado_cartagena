/** Modelos del borrador de registro. Separados por responsabilidad (brief §9). */

export interface DatosPersonales {
  nombreCompleto: string;
  tipoDocumento: string;
  numeroDocumento: string;
  fechaNacimiento: string;
  celular: string;
  correo: string;
  /** Solo en memoria: nunca se persiste en sessionStorage. */
  password: string;
  confirmarPassword: string;
}

export interface DatosComerciales {
  nombreNegocio: string;
  tiempoVendiendo: string;
  tipoVendedor: string;
  categoria: string;
  descripcion: string;
}

export interface DatosUbicacion {
  sector: string;
  ubicacionPuesto: string;
  puntoReferencia: string;
  tipoPuesto: string;
}

export type LadoCarnet = 'frontal' | 'posterior';

/** Fase de la interfaz de carga (lo que ve la persona). */
export type FaseCarga = 'vacio' | 'subiendo' | 'procesando' | 'listo' | 'error';

/**
 * Estado del documento según la regla de honestidad del brief.
 * `aprobado_revision_autorizada` solo lo asigna una persona o fuente autorizada: nunca el cliente.
 */
export type EstadoDocumento =
  | 'imagen_cargada'
  | 'datos_leidos'
  | 'pendiente_revision'
  | 'aprobado_revision_autorizada'
  | 'ilegible';

export type Nitidez = 0 | 1 | 2 | 3 | 4;

export interface AnalisisDocumento {
  nitidez: Nitidez;
  legible: boolean;
  /** OCR = solo extracción de texto. No confirma autenticidad. */
  ocr?: { nombre?: string; numero?: string; vigencia?: string };
  /** true mientras el análisis venga de la capa simulada. */
  simulado: boolean;
}

export interface DocumentoCarnet {
  fase: FaseCarga;
  progreso: number;
  /** Imagen solo en memoria (object URL); nunca se persiste. */
  previewUrl?: string;
  nombreArchivo?: string;
  idServicio?: string;
  estado?: EstadoDocumento;
  analisis?: AnalisisDocumento;
  error?: string;
  /** archivo = formato/tamaño inválido · ilegible = foto borrosa · proceso = no se pudo procesar. */
  motivoError?: 'archivo' | 'ilegible' | 'proceso';
}

export interface DocumentosCarnet {
  frontal: DocumentoCarnet;
  posterior: DocumentoCarnet;
  sinCarnet: boolean;
  situacion: string;
}

export type EstadoSolicitud = 'recibida' | 'en_revision' | 'aprobada' | 'requiere_correcciones' | 'no_aprobada';

export interface Solicitud {
  numero: string;
  estado: EstadoSolicitud;
  enviadaEn: string;
  revisionManual: boolean;
  /** true si la "recepción" la hizo el servicio simulado (no hay servidor). */
  simulada: boolean;
}

export interface RegistroDraft {
  personal: DatosPersonales;
  comercial: DatosComerciales;
  ubicacion: DatosUbicacion;
  documentos: DocumentosCarnet;
}

export type StepKey = 'personal' | 'comercial' | 'ubicacion' | 'carnet' | 'confirmacion';
