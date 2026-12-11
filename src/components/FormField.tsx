/**
 * Contenedor accesible de un campo: etiqueta visible, control, icono de estado
 * y mensaje (ayuda o error con role="alert").
 */
import type { ReactNode } from 'react';
import { StatusDot } from './Icon';

export interface FieldStatus {
  error?: string;
  valid?: boolean;
}

interface FormFieldProps extends FieldStatus {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  /** Etiqueta "Por confirmar" para reglas de negocio pendientes. */
  pending?: string;
  control?: 'text' | 'select' | 'pw' | 'area' | 'date' | 'prefix';
  className?: string;
  after?: ReactNode;
  children: ReactNode;
}

export const describedBy = (id: string, { error, hint, pending }: { error?: string; hint?: unknown; pending?: string }) =>
  [error ? `${id}-error` : hint ? `${id}-hint` : null, pending ? `${id}-pending` : null].filter(Boolean).join(' ') || undefined;

export function FormField({ id, label, required, optional, hint, pending, error, valid, control = 'text', className = '', after, children }: FormFieldProps) {
  const state = error ? 'is-err' : valid ? 'is-ok' : '';
  const controlCls = ['control', control !== 'text' && `control--${control}`, control === 'prefix' && 'control--prefix'].filter(Boolean).join(' ');
  return (
    <div className={`field ${state} ${className}`}>
      <label htmlFor={id} className="label">
        {label}
        {required && <span className="req" aria-hidden="true">*</span>}
        {optional && <span className="opt">(opcional)</span>}
      </label>
      <div className={controlCls}>
        {children}
        {(error || valid) && (
          <span className="state-icon" key={error ? 'e' : 'o'}>
            <StatusDot kind={error ? 'err' : 'ok'} />
          </span>
        )}
      </div>
      {after}
      {error ? (
        <p id={`${id}-error`} className="msg is-err" role="alert">
          <StatusDot kind="err" size={16} />
          <span>{error}</span>
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="msg">
            {hint}
          </p>
        )
      )}
      {pending && (
        <p id={`${id}-pending`} className="msg">
          <span className="pending-tag">Por confirmar</span>
          <span>{pending}</span>
        </p>
      )}
    </div>
  );
}
