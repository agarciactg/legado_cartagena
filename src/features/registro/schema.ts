/**
 * Esquemas de validación por paso (Zod). Única fuente de verdad de las reglas:
 * los usan los formularios, el contador de "datos faltantes" y la guarda de rutas.
 */
import { z } from 'zod';
import { appConfig } from '@/config/appConfig';
import { tiposDocumento, tiemposVendiendo, tiposVendedor, categorias, sectores, tiposPuesto } from './catalogs';
import type { DocumentosCarnet } from './types';

const requerido = (msg: string) => z.string().trim().min(1, msg);
const unoDe = (lista: { value: string }[], msg: string) =>
  z.string().refine((v) => lista.some((o) => o.value === v), msg);

export const passwordRules = [
  { id: 'len', label: 'Mínimo 8 caracteres', test: (v: string) => v.length >= 8 },
  { id: 'upper', label: 'Una mayúscula', test: (v: string) => /[A-ZÁÉÍÓÚÑ]/.test(v) },
  { id: 'num', label: 'Un número', test: (v: string) => /\d/.test(v) },
] as const;

/** Normaliza el celular: quita espacios, guiones y un +57 inicial. */
export const normalizarCelular = (v: string) => v.replace(/[\s-]/g, '').replace(/^\+?57(?=3\d{9}$)/, '');

export function calcularEdad(fechaISO: string, hoy = new Date()): number {
  const f = new Date(`${fechaISO}T00:00:00`);
  let edad = hoy.getFullYear() - f.getFullYear();
  const m = hoy.getMonth() - f.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < f.getDate())) edad--;
  return edad;
}

const personalBase = z.object({
  nombreCompleto: requerido('Escribe tu nombre completo').refine(
    (v) => v.trim().split(/\s+/).filter((p) => /^[\p{L}'.-]{2,}$/u.test(p)).length >= 2,
    'Escribe al menos un nombre y un apellido',
  ),
  tipoDocumento: unoDe(tiposDocumento, 'Selecciona el tipo de documento'),
  numeroDocumento: requerido('Escribe el número de documento').refine(
    (v) => /^[A-Za-z0-9]{5,15}$/.test(v.trim()),
    'Usa entre 5 y 15 letras o números, sin puntos ni espacios',
  ),
  fechaNacimiento: requerido('Indica tu fecha de nacimiento')
    .refine((v) => !Number.isNaN(new Date(`${v}T00:00:00`).getTime()), 'La fecha no es válida')
    .refine((v) => new Date(`${v}T00:00:00`) <= new Date(), 'La fecha no puede ser posterior a hoy')
    .refine((v) => calcularEdad(v) <= 110, 'Revisa el año de nacimiento')
    .refine(
      (v) => appConfig.registro.edadMinima === null || calcularEdad(v) >= appConfig.registro.edadMinima,
      `Debes tener al menos ${appConfig.registro.edadMinima ?? ''} años`,
    ),
  celular: requerido('Escribe tu número de celular').refine(
    (v) => /^3\d{9}$/.test(normalizarCelular(v)),
    'Debe tener 10 dígitos y empezar por 3. Ej.: 300 123 4567',
  ),
  correo: requerido('Escribe tu correo electrónico').email('Revisa el correo. Ej.: nombre@correo.com'),
  password: z
    .string()
    .min(1, 'Crea una contraseña')
    .refine((v) => passwordRules.every((r) => r.test(v)), 'La contraseña no cumple todos los requisitos'),
});

// Se usa una intersección para que "las contraseñas no coinciden" se evalúe
// aunque otros campos todavía tengan errores (los refine de objeto en Zod 3
// solo corren si todo el objeto es válido).
const coincidencia = z
  .object({ password: z.string(), confirmarPassword: z.string().min(1, 'Confirma tu contraseña') })
  .refine((d) => d.password === d.confirmarPassword, {
    path: ['confirmarPassword'],
    message: 'Las contraseñas no coinciden',
  });

export const personalSchema = personalBase.and(coincidencia);

/**
 * Paso 1 cuando la persona YA tiene cuenta (entró con un proveedor o creó su acceso):
 * no se vuelve a pedir contraseña.
 */
export const personalConCuentaSchema = personalBase.omit({ password: true });

export const esquemaPersonal = (conCuenta: boolean) => (conCuenta ? personalConCuentaSchema : personalSchema);

export const comercialSchema = z.object({
  nombreNegocio: requerido('Escribe el nombre de tu negocio o cómo te conocen').max(80, 'Máximo 80 caracteres'),
  tiempoVendiendo: unoDe(tiemposVendiendo, 'Selecciona cuánto tiempo llevas vendiendo'),
  tipoVendedor: unoDe(tiposVendedor, 'Elige el tipo de vendedor'),
  categoria: unoDe(categorias, 'Elige una categoría'),
  descripcion: requerido('Cuéntanos qué vendes u ofreces')
    .min(10, 'Escribe al menos 10 caracteres')
    .max(appConfig.registro.maxDescripcion, `Máximo ${appConfig.registro.maxDescripcion} caracteres`),
});

export const ubicacionSchema = z.object({
  sector: unoDe(sectores, 'Selecciona el sector o zona'),
  ubicacionPuesto: requerido('Describe dónde está tu puesto').min(3, 'Escribe al menos 3 caracteres').max(120, 'Máximo 120 caracteres'),
  puntoReferencia: z.string().max(120, 'Máximo 120 caracteres'),
  tipoPuesto: unoDe(tiposPuesto, 'Elige el tipo de puesto'),
});

export const confirmacionSchema = z.object({
  aceptaTerminos: z.literal(true, { errorMap: () => ({ message: 'Debes aceptar los términos y condiciones' }) }),
  aceptaDatos: z.literal(true, { errorMap: () => ({ message: 'Debes autorizar el tratamiento de datos' }) }),
});

/** Cuántos campos distintos tienen problemas según un esquema. */
export function contarFaltantes(schema: z.ZodTypeAny, data: unknown): number {
  const r = schema.safeParse(data);
  if (r.success) return 0;
  return new Set(r.error.issues.map((i) => String(i.path[0]))).size;
}

/** Requisitos del paso de carnet (no es un formulario clásico). */
export function faltantesCarnet(d: DocumentosCarnet): number {
  if (d.sinCarnet) return 0;
  let n = d.frontal.fase === 'listo' ? 0 : 1;
  if (d.posterior.fase !== 'vacio' && d.posterior.fase !== 'listo') n += 1;
  return n;
}
