/**
 * Cámara + lectura continua de QR. Libera la cámara al detener, al encontrar
 * un código o al desmontar. No guarda imágenes.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { leerQr } from '@/features/consumidor/qr';

export type EstadoEscaner = 'inactivo' | 'solicitando' | 'escaneando' | 'error';
export type ErrorEscaner = 'permiso' | 'sin-camara' | 'no-soportado' | 'en-uso' | 'otro';

const INTERVALO_MS = 220;

export function useQrScanner(onDetectado: (texto: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number>();
  const callbackRef = useRef(onDetectado);
  callbackRef.current = onDetectado;
  const [estado, setEstado] = useState<EstadoEscaner>('inactivo');
  const [error, setError] = useState<ErrorEscaner | null>(null);

  const detener = useCallback(() => {
    window.clearTimeout(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setEstado((e) => (e === 'error' ? e : 'inactivo'));
  }, []);

  const ciclo = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !streamRef.current) return;
    const texto = await leerQr(video).catch(() => null);
    if (!streamRef.current) return;
    if (texto) {
      detener();
      callbackRef.current(texto);
      return;
    }
    timerRef.current = window.setTimeout(ciclo, INTERVALO_MS);
  }, [detener]);

  const iniciar = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('no-soportado');
      setEstado('error');
      return;
    }
    setEstado('solicitando');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      setEstado('escaneando');
      timerRef.current = window.setTimeout(ciclo, INTERVALO_MS);
    } catch (e) {
      const nombre = (e as DOMException)?.name;
      setError(
        nombre === 'NotAllowedError' || nombre === 'SecurityError'
          ? 'permiso'
          : nombre === 'NotFoundError' || nombre === 'OverconstrainedError'
            ? 'sin-camara'
            : nombre === 'NotReadableError'
              ? 'en-uso'
              : 'otro',
      );
      setEstado('error');
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, [ciclo]);

  useEffect(() => detener, [detener]);

  return { videoRef, estado, error, iniciar, detener };
}
