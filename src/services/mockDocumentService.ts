/**
 * ⚠️ SERVICIO SIMULADO de carga y lectura de documentos.
 * - La "subida" no sale del navegador: la imagen queda en memoria.
 * - La nitidez se estima localmente a partir de la resolución real de la imagen.
 * - El OCR devuelve datos FICTICIOS (la interfaz lo marca como "Lectura simulada").
 * Nada de esto valida la autenticidad del carnet.
 */
import { appConfig } from '@/config/appConfig';
import type { AnalisisDocumento, LadoCarnet, Nitidez } from '@/features/registro/types';
import { DocumentoError, type DocumentService } from './types';

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Prefijo que usan los controles de demostración para forzar una foto borrosa. */
export const PREFIJO_SIMULACION_BORROSA = 'simulacion-borrosa';

async function medirImagen(file: File): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(file);
    const size = { width: bmp.width, height: bmp.height };
    bmp.close();
    return size;
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('decode'));
    };
    img.src = url;
  });
}

export class MockDocumentService implements DocumentService {
  private archivos = new Map<string, { file: File; lado: LadoCarnet }>();

  async subir(file: File, lado: LadoCarnet, onProgress: (pct: number) => void) {
    let pct = 0;
    while (pct < 100) {
      await espera(170);
      pct = Math.min(100, pct + 9 + Math.round(Math.random() * 10));
      onProgress(pct);
    }
    const id = crypto.randomUUID();
    this.archivos.set(id, { file, lado });
    return { id };
  }

  async analizar(id: string): Promise<AnalisisDocumento> {
    const registro = this.archivos.get(id);
    if (!registro) throw new DocumentoError('No encontramos la imagen. Vuelve a cargarla.');
    await espera(1500);

    let size: { width: number; height: number };
    try {
      size = await medirImagen(registro.file);
    } catch {
      throw new DocumentoError('No pudimos abrir esta imagen. Puede estar dañada o en un formato no compatible.');
    }

    const lado = Math.min(size.width, size.height);
    const min = appConfig.documentos.ladoMinimoPx;
    let nitidez: Nitidez = lado >= min * 1.6 ? 4 : lado >= min ? 3 : lado >= min * 0.6 ? 2 : 1;
    if (registro.file.name.startsWith(PREFIJO_SIMULACION_BORROSA)) nitidez = 1;
    const legible = nitidez >= 2;

    return {
      nitidez,
      legible,
      simulado: true,
      ocr: legible
        ? registro.lado === 'frontal'
          ? { nombre: 'María Fernanda Pérez Ruiz', numero: 'MDM-04521', vigencia: '31/12/2027' }
          : { numero: 'MDM-04521' }
        : undefined,
    };
  }
}
