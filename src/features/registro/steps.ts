import type { RegistroDraft, StepKey } from './types';
import { comercialSchema, contarFaltantes, esquemaPersonal, faltantesCarnet, ubicacionSchema } from './schema';

export interface StepMeta {
  key: StepKey;
  path: string;
  /** Etiqueta corta para el indicador de progreso. */
  label: string;
  title: string;
  description: string;
}

export const BASE = '/registro';

export const STEPS: StepMeta[] = [
  { key: 'personal', path: `${BASE}/personal`, label: 'Personal', title: 'Información personal', description: 'Tus datos de identificación y de contacto. Con ellos crearás tu acceso.' },
  { key: 'comercial', path: `${BASE}/comercial`, label: 'Negocio', title: 'Información comercial', description: 'Cuéntanos qué vendes y cómo trabajas en el Malecón.' },
  { key: 'ubicacion', path: `${BASE}/ubicacion`, label: 'Ubicación', title: '¿Dónde trabajas?', description: 'Ayúdanos a ubicar tu puesto dentro del Malecón del Mar.' },
  { key: 'carnet', path: `${BASE}/carnet`, label: 'Carnet', title: 'Carnet de vendedor', description: 'Sube una foto clara de tu carnet. Una persona revisará tu documento.' },
  { key: 'confirmacion', path: `${BASE}/confirmacion`, label: 'Confirmar', title: 'Revisa y envía', description: 'Confirma que todo esté bien antes de enviar tu solicitud.' },
];

export const stepIndex = (key: StepKey) => STEPS.findIndex((s) => s.key === key);

/** `conCuenta`: la persona ya tiene acceso (no se exige contraseña en el paso 1). */
export function faltantesDelPaso(draft: RegistroDraft, key: StepKey, conCuenta = false): number {
  switch (key) {
    case 'personal':
      return contarFaltantes(esquemaPersonal(conCuenta), draft.personal);
    case 'comercial':
      return contarFaltantes(comercialSchema, draft.comercial);
    case 'ubicacion':
      return contarFaltantes(ubicacionSchema, draft.ubicacion);
    case 'carnet':
      return faltantesCarnet(draft.documentos);
    case 'confirmacion':
      return 0;
  }
}

/** Índice del primer paso incompleto (o el último si todo está completo). */
export function primerPasoIncompleto(draft: RegistroDraft, conCuenta = false): number {
  const i = STEPS.findIndex((s) => s.key !== 'confirmacion' && faltantesDelPaso(draft, s.key, conCuenta) > 0);
  return i === -1 ? STEPS.length - 1 : i;
}

export function textoFaltantes(n: number): string {
  if (n === 0) return 'Todo listo para continuar';
  return n === 1 ? 'Falta completar o corregir 1 dato' : `Faltan completar o corregir ${n} datos`;
}
