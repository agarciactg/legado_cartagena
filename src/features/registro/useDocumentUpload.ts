/**
 * Orquesta la carga de una cara del carnet: validación en cliente, vista previa
 * en memoria, subida con progreso y análisis (simulado mientras no haya backend).
 */
import { useCallback, useRef } from 'react';
import { appConfig } from '@/config/appConfig';
import { documentService, DocumentoError } from '@/services';
import { useRegistro } from './store';
import type { LadoCarnet } from './types';

/** Token por lado: descarta resultados de cargas que fueron reemplazadas o eliminadas. */
const tokens: Record<LadoCarnet, number> = { frontal: 0, posterior: 0 };

export function validarArchivo(file: File): string | null {
  const { tiposAceptados, maxSizeMB, extensionesTexto } = appConfig.documentos;
  if (!(tiposAceptados as readonly string[]).includes(file.type)) {
    return `Este archivo no es una imagen compatible. Usa ${extensionesTexto}.`;
  }
  if (file.size === 0) return 'El archivo está vacío. Elige otra imagen.';
  if (file.size > maxSizeMB * 1024 * 1024) {
    return `La imagen pesa ${(file.size / 1024 / 1024).toFixed(1)} MB. El máximo es ${maxSizeMB} MB.`;
  }
  return null;
}

export function useDocumentUpload(lado: LadoCarnet) {
  const { draft, actualizarDocumento } = useRegistro();
  const doc = draft.documentos[lado];
  const previewRef = useRef(doc.previewUrl);
  previewRef.current = doc.previewUrl;

  const liberarVista = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  };

  const cargar = useCallback(
    async (file: File) => {
      const token = ++tokens[lado];
      const vigente = () => tokens[lado] === token;
      liberarVista();

      const invalido = validarArchivo(file);
      if (invalido) {
        actualizarDocumento(lado, { fase: 'error', motivoError: 'archivo', error: invalido, nombreArchivo: file.name }, true);
        return;
      }

      const previewUrl = URL.createObjectURL(file);
      actualizarDocumento(lado, { fase: 'subiendo', progreso: 0, previewUrl, nombreArchivo: file.name }, true);

      try {
        const { id } = await documentService.subir(file, lado, (pct) => vigente() && actualizarDocumento(lado, { progreso: pct }));
        if (!vigente()) return;
        actualizarDocumento(lado, { fase: 'procesando', idServicio: id, estado: 'imagen_cargada' });

        const analisis = await documentService.analizar(id);
        if (!vigente()) return;
        if (analisis.legible) {
          // Datos leídos (OCR) → queda pendiente de revisión humana. Nunca "verificado".
          actualizarDocumento(lado, { fase: 'listo', analisis, estado: 'pendiente_revision' });
        } else {
          actualizarDocumento(lado, {
            fase: 'error',
            motivoError: 'ilegible',
            analisis,
            estado: 'ilegible',
            error: 'La foto se ve borrosa y no se puede leer el texto.',
          });
        }
      } catch (e) {
        if (!vigente()) return;
        actualizarDocumento(lado, {
          fase: 'error',
          motivoError: 'proceso',
          estado: 'ilegible',
          error: e instanceof DocumentoError ? e.message : 'No pudimos procesar la imagen. Inténtalo de nuevo.',
        });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lado, actualizarDocumento],
  );

  const eliminar = useCallback(() => {
    tokens[lado]++;
    liberarVista();
    actualizarDocumento(lado, {}, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lado, actualizarDocumento]);

  return { doc, cargar, eliminar };
}
