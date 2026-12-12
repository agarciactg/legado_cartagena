/** Validación de los formularios de acceso (Zod), con las mismas reglas de contraseña del registro. */
import { z } from 'zod';
import { passwordRules } from '@/features/registro/schema';

const correo = z.string().trim().min(1, 'Escribe tu correo electrónico').email('Revisa el correo. Ej.: nombre@correo.com');
const passwordNueva = z
  .string()
  .min(1, 'Crea una contraseña')
  .refine((v) => passwordRules.every((r) => r.test(v)), 'La contraseña no cumple todos los requisitos');

export const loginSchema = z.object({
  correo,
  password: z.string().min(1, 'Escribe tu contraseña'),
});
export type LoginDatos = z.infer<typeof loginSchema>;

export const recuperarSchema = z.object({ correo });
export type RecuperarDatos = z.infer<typeof recuperarSchema>;

const confirmacion = z
  .object({ password: z.string(), confirmarPassword: z.string().min(1, 'Confirma tu contraseña') })
  .refine((d) => d.password === d.confirmarPassword, { path: ['confirmarPassword'], message: 'Las contraseñas no coinciden' });

export const nombreSchema = z
  .string()
  .trim()
  .min(1, 'Escribe tu nombre')
  .max(120, 'Máximo 120 caracteres')
  .refine((v) => /\p{L}{2,}/u.test(v), 'Escribe tu nombre');

export const cuentaConsumidorSchema = z
  .object({
    nombre: nombreSchema,
    correo,
    password: passwordNueva,
    aceptaDatos: z.literal(true, { errorMap: () => ({ message: 'Debes aceptar los términos y el tratamiento de datos' }) }),
  })
  .and(confirmacion);
export type CuentaConsumidorDatos = z.infer<typeof cuentaConsumidorSchema>;

export const contrasenaSchema = z.object({ password: passwordNueva }).and(confirmacion);
export type ContrasenaDatos = z.infer<typeof contrasenaSchema>;
