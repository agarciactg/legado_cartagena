import { appConfig } from '@/config/appConfig';
import type { AnalisisDocumento, LadoCarnet } from '@/features/registro/types';
import { DocumentoError, type DocumentService } from './types';

export class HttpDocumentService implements DocumentService {
  private base = appConfig.apiUrl;

  async subir(file: File, lado: LadoCarnet, onProgress: (pct: number) => void): Promise<{ id: string }> {
    // XMLHttpRequest para poder reportar progreso real de subida.
    return new Promise((resolve, reject) => {
      const form = new FormData();
      form.append('archivo', file);
      form.append('lado', lado);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${this.base}/documentos/subir`);

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            onProgress(100);
            resolve({ id: data.id });
          } catch {
            reject(new DocumentoError('Respuesta inesperada del servidor.'));
          }
        } else {
          let detalle = `Error ${xhr.status}`;
          try {
            detalle = JSON.parse(xhr.responseText).detail ?? detalle;
          } catch { /* noop */ }
          reject(new DocumentoError(detalle));
        }
      });

      xhr.addEventListener('error', () => reject(new DocumentoError('No se pudo conectar con el servidor.')));
      xhr.addEventListener('abort', () => reject(new DocumentoError('La subida fue cancelada.')));

      xhr.send(form);
    });
  }

  async analizar(id: string): Promise<AnalisisDocumento> {
    const res = await fetch(`${this.base}/documentos/${encodeURIComponent(id)}/analizar`);
    if (!res.ok) {
      if (res.status === 404) throw new DocumentoError('No encontramos la imagen. Vuelve a cargarla.');
      throw new DocumentoError(`Error al analizar el documento (${res.status}).`);
    }
    const data = await res.json();
    const a = data.analisis;
    return {
      nitidez: a.nitidez,
      legible: a.legible,
      simulado: a.simulado ?? false,
    };
  }
}
