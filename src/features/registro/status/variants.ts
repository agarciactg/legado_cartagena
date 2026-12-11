/**
 * Contenido de las 5 variantes de estado de la solicitud.
 * Ninguna implica una aprobación automática: "aprobada" solo puede venir
 * de una revisión autorizada registrada en el backend.
 */
import type { IconName } from '@/components/Icon';
import type { TimelineItem } from '@/components/StatusTimeline';
import type { EstadoSolicitud, StepKey } from '../types';
import { appConfig } from '@/config/appConfig';

export interface VarianteEstado {
  icon: IconName;
  iconBg: string;
  iconColor: string;
  eyebrow: string;
  title: string;
  text: string;
  badge: { tone: 'ok' | 'wait' | 'err' | 'info'; text: string };
  alert?: { tone: 'info' | 'warn' | 'err' | 'ok'; title: string; text: string };
  timeline: TimelineItem[];
  /** Solo en "requiere_correcciones": qué corregir y en qué paso. */
  correccion?: { dato: string; paso: StepKey };
}

const t = appConfig.registro.tiempoRespuesta;

export const VARIANTES: Record<EstadoSolicitud, VarianteEstado> = {
  recibida: {
    icon: 'check',
    iconBg: 'var(--green)',
    iconColor: '#fff',
    eyebrow: 'Solicitud enviada',
    title: '¡Recibimos tu solicitud!',
    text: 'Gracias por registrarte. Ahora revisaremos tus datos y tu carnet.',
    badge: { tone: 'wait', text: 'Pendiente de revisión' },
    alert: { tone: 'info', title: 'Te avisaremos por correo y celular', text: `Tiempo estimado de respuesta: ${t}.` },
    timeline: [
      { title: 'Solicitud recibida', text: 'Tus datos llegaron completos.', state: 'done' },
      { title: 'En revisión', text: 'Una persona autorizada revisará tu información y tu carnet.', state: 'cur' },
      { title: 'Resultado', text: 'Te contaremos si fue aprobada o si hay algo por corregir.', state: 'todo' },
    ],
  },
  en_revision: {
    icon: 'clock',
    iconBg: 'var(--yellow)',
    iconColor: 'var(--ink)',
    eyebrow: 'En revisión',
    title: 'Estamos verificando tu información',
    text: 'Te avisaremos cuando tengamos una actualización.',
    badge: { tone: 'wait', text: 'En revisión' },
    timeline: [
      { title: 'Solicitud recibida', state: 'done' },
      { title: 'En revisión', text: 'Revisión de datos y documento en curso.', state: 'cur' },
      { title: 'Resultado', state: 'todo' },
    ],
  },
  aprobada: {
    icon: 'star',
    iconBg: 'var(--red)',
    iconColor: 'var(--yellow)',
    eyebrow: 'Solicitud aprobada',
    title: `¡Ya haces parte de ${appConfig.appName}!`,
    text: 'Tu registro fue revisado y aprobado. Pronto podrás usar todas las funciones para vendedores.',
    badge: { tone: 'ok', text: 'Aprobado por revisión autorizada' },
    timeline: [
      { title: 'Solicitud recibida', state: 'done' },
      { title: 'Revisión completada', state: 'done' },
      { title: 'Aprobada', text: 'Aprobado por revisión autorizada.', state: 'done' },
    ],
  },
  requiere_correcciones: {
    icon: 'pencil',
    iconBg: 'var(--yellow)',
    iconColor: 'var(--ink)',
    eyebrow: 'Requiere correcciones',
    title: 'Revisa algunos datos',
    text: 'Encontramos algo que necesitamos que corrijas. El resto de tu información se conserva.',
    badge: { tone: 'err', text: 'Requiere correcciones' },
    alert: { tone: 'warn', title: 'Qué debes corregir', text: 'Foto frontal del carnet: no se leen bien el nombre ni el número.' },
    correccion: { dato: 'Foto frontal del carnet', paso: 'carnet' },
    timeline: [
      { title: 'Solicitud recibida', state: 'done' },
      { title: 'Revisión', text: 'Necesitamos una corrección para continuar.', state: 'bad' },
      { title: 'Resultado', state: 'todo' },
    ],
  },
  no_aprobada: {
    icon: 'info',
    iconBg: '#F3EEE2',
    iconColor: 'var(--deep)',
    eyebrow: 'Resultado de la revisión',
    title: 'No pudimos aprobar tu solicitud',
    text: 'Sabemos que esta no es la respuesta que esperabas. Podemos orientarte sobre los siguientes pasos.',
    badge: { tone: 'info', text: 'No aprobada' },
    alert: { tone: 'info', title: 'Motivo', text: '[Motivo por definir]' },
    timeline: [
      { title: 'Solicitud recibida', state: 'done' },
      { title: 'Revisión completada', state: 'done' },
      { title: 'No aprobada', state: 'bad' },
    ],
  },
};

export const ESTADOS = Object.keys(VARIANTES) as EstadoSolicitud[];
