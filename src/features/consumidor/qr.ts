/**
 * Lectura de códigos QR.
 * - Usa la API nativa BarcodeDetector cuando existe (Chrome/Android) y jsQR en el resto (iOS, Firefox).
 * - El contenido del QR NUNCA se abre como enlace: solo se extrae un código de vendedor válido.
 */
import jsQR from 'jsqr';
import { appConfig } from '@/config/appConfig';

/** Extrae el código de vendedor del texto de un QR, o null si no es un código de la plataforma. */
export function parseCodigoVendedor(texto: string): string | null {
  const t = texto.trim();
  const { esquema, patronCodigo } = appConfig.qr;
  let candidato = t;

  if (t.toLowerCase().startsWith(esquema)) {
    candidato = t.slice(esquema.length);
  } else if (/^https?:\/\//i.test(t)) {
    try {
      const m = new URL(t).pathname.match(/\/v\/([^/?#]+)\/?$/i);
      if (!m) return null;
      candidato = decodeURIComponent(m[1]);
    } catch {
      return null;
    }
  }
  const codigo = candidato.trim().toUpperCase();
  return patronCodigo.test(codigo) ? codigo : null;
}

interface DetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}

let detectorNativo: DetectorLike | null | undefined;

async function obtenerDetector(): Promise<DetectorLike | null> {
  if (detectorNativo !== undefined) return detectorNativo;
  const BD = (globalThis as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): DetectorLike; getSupportedFormats?: () => Promise<string[]> } }).BarcodeDetector;
  try {
    detectorNativo = BD && (await BD.getSupportedFormats?.())?.includes('qr_code') ? new BD({ formats: ['qr_code'] }) : null;
  } catch {
    detectorNativo = null;
  }
  return detectorNativo;
}

const lienzo = typeof document !== 'undefined' ? document.createElement('canvas') : null;

/** Decodifica un QR desde un video o una imagen. Devuelve el texto o null. */
export async function leerQr(fuente: HTMLVideoElement | ImageBitmap, maxLado = 720): Promise<string | null> {
  const ancho = fuente instanceof HTMLVideoElement ? fuente.videoWidth : fuente.width;
  const alto = fuente instanceof HTMLVideoElement ? fuente.videoHeight : fuente.height;
  if (!ancho || !alto) return null;

  const nativo = await obtenerDetector();
  if (nativo) {
    try {
      const r = await nativo.detect(fuente);
      if (r[0]?.rawValue) return r[0].rawValue;
    } catch {
      /* continúa con jsQR */
    }
  }

  if (!lienzo) return null;
  const escala = Math.min(1, maxLado / Math.max(ancho, alto));
  lienzo.width = Math.round(ancho * escala);
  lienzo.height = Math.round(alto * escala);
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(fuente, 0, 0, lienzo.width, lienzo.height);
  const datos = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
  return jsQR(datos.data, datos.width, datos.height, { inversionAttempts: 'attemptBoth' })?.data ?? null;
}

export async function leerQrDeArchivo(file: File): Promise<string | null> {
  const bmp = await createImageBitmap(file);
  try {
    return await leerQr(bmp, 1200);
  } finally {
    bmp.close();
  }
}
