/**
 * Formulario de un paso: React Hook Form + Zod, validación al salir del campo
 * y en vivo después, conteo de datos faltantes y guardado con estado de carga.
 */
import { useState } from 'react';
import { useForm, type DefaultValues, type FieldValues, type Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodType } from 'zod';
import type { FieldStatus } from '@/components/FormField';

/** Pausa breve que comunica "Guardando…" (simulada: no hay servidor). */
export const SAVE_DELAY_MS = 600;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function useStepForm<T extends FieldValues>(schema: ZodType<T, any, any>, defaultValues: T) {
  const form = useForm<T>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: defaultValues as DefaultValues<T>,
  });
  const [saving, setSaving] = useState(false);
  const values = form.watch();

  // Problemas actuales según el esquema (aunque el campo no se haya tocado).
  const parsed = schema.safeParse(values);
  const issues = new Set(parsed.success ? [] : parsed.error.issues.map((i) => String(i.path[0])));
  const missing = issues.size;

  const { errors, touchedFields } = form.formState;

  /** Estado visual de un campo: error (tras tocarlo) o válido. */
  const status = (name: Path<T>): FieldStatus => {
    const err = (errors as Record<string, { message?: string }>)[name]?.message;
    const value = values[name as keyof T];
    const touched = Boolean((touchedFields as Record<string, unknown>)[name]);
    const hasValue = typeof value === 'string' ? value.trim() !== '' : Boolean(value);
    return { error: err, valid: !err && !issues.has(name) && (touched || hasValue) };
  };

  /** Selección por botones (chips, tarjetas, mapa). */
  const choose = (name: Path<T>, value: string) =>
    form.setValue(name, value as never, { shouldValidate: true, shouldTouch: true, shouldDirty: true });

  const submit = (onSave: (data: T) => void | Promise<void>) =>
    form.handleSubmit(async (data) => {
      setSaving(true);
      try {
        await espera(SAVE_DELAY_MS);
        await onSave(data);
      } finally {
        setSaving(false);
      }
    });

  return { form, values, missing, status, choose, submit, saving };
}
