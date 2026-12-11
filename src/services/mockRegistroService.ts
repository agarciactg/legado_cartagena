/**
 * ⚠️ SERVICIO SIMULADO. No hay servidor: la solicitud NO se almacena en ningún
 * sistema y el número de solicitud es ficticio. Solo demuestra el flujo.
 */
import type { EstadoSolicitud } from '@/features/registro/types';
import type { RegistroService, RespuestaEnvio, SolicitudPayload } from './types';

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class MockRegistroService implements RegistroService {
  private estados = new Map<string, EstadoSolicitud>();

  async enviarSolicitud(payload: SolicitudPayload): Promise<RespuestaEnvio> {
    await espera(1200);
    const numero = `MDM-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}`;
    this.estados.set(numero, 'recibida');
    // Toda solicitud queda pendiente de revisión humana. Nunca se aprueba sola.
    return { numero, estado: 'recibida', revisionManual: payload.documentos.sinCarnet };
  }

  async obtenerEstado(numero: string): Promise<EstadoSolicitud> {
    await espera(400);
    return this.estados.get(numero) ?? 'recibida';
  }
}
