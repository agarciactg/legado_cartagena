import { appConfig } from '@/config/appConfig';
import type { EstadoSolicitud } from '@/features/registro/types';
import type { RegistroService, RespuestaEnvio, SolicitudPayload } from './types';

export class HttpRegistroService implements RegistroService {
  private base = appConfig.apiUrl;

  async enviarSolicitud(payload: SolicitudPayload): Promise<RespuestaEnvio> {
    const body = {
      cuenta_id: payload.cuentaId,
      personal: {
        nombre_completo: payload.personal.nombreCompleto,
        tipo_documento: payload.personal.tipoDocumento,
        numero_documento: payload.personal.numeroDocumento,
        fecha_nacimiento: payload.personal.fechaNacimiento,
        celular: payload.personal.celular,
        correo: payload.personal.correo,
        password: payload.personal.password,
      },
      comercial: {
        nombre_negocio: payload.comercial.nombreNegocio,
        tiempo_vendiendo: payload.comercial.tiempoVendiendo,
        tipo_vendedor: payload.comercial.tipoVendedor,
        categoria: payload.comercial.categoria,
        descripcion: payload.comercial.descripcion,
      },
      ubicacion: {
        sector: payload.ubicacion.sector,
        ubicacion_puesto: payload.ubicacion.ubicacionPuesto,
        punto_referencia: payload.ubicacion.puntoReferencia,
        tipo_puesto: payload.ubicacion.tipoPuesto,
      },
      documentos: {
        sin_carnet: payload.documentos.sinCarnet,
        situacion: payload.documentos.situacion,
        frontal_id: payload.documentos.frontalId,
        posterior_id: payload.documentos.posteriorId,
      },
      acepta_terminos: payload.aceptaTerminos,
      acepta_datos: payload.aceptaDatos,
    };

    const res = await fetch(`${this.base}/registro/solicitud`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail ?? `Error ${res.status}`);
    }

    const data = await res.json();
    return {
      numero: data.numero,
      estado: data.estado as EstadoSolicitud,
      revisionManual: data.revision_manual,
    };
  }

  async obtenerEstado(numero: string): Promise<EstadoSolicitud> {
    const res = await fetch(`${this.base}/registro/solicitud/${encodeURIComponent(numero)}`);
    if (!res.ok) {
      if (res.status === 404) throw new Error('Solicitud no encontrada');
      throw new Error(`Error ${res.status}`);
    }
    const data = await res.json();
    return data.estado as EstadoSolicitud;
  }
}
