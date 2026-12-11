/** Selección única con chips y con tarjetas de categoría (aria-pressed + role="group"). */
import { useId } from 'react';
import { Icon, StatusDot, type IconName } from './Icon';
import type { FieldStatus } from './FormField';

interface Option {
  value: string;
  label: string;
  descripcion?: string;
  icon?: IconName;
}

interface ChoiceGroupProps extends FieldStatus {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  /** Muestra la etiqueta "Ejemplo" / "Opciones de ejemplo". */
  exampleTag?: string;
  variant?: 'chips' | 'cards';
  name: string;
}

export function ChoiceGroup({ label, options, value, onChange, required, exampleTag, variant = 'chips', error, name }: ChoiceGroupProps) {
  const labelId = useId();
  const errId = `${name}-error`;
  return (
    <div className="field">
      <div className="section-label" id={labelId}>
        {label}
        {required && <span className="req" aria-hidden="true">*</span>}
        {exampleTag && <span className="tag-example">{exampleTag}</span>}
      </div>
      <div
        role="group"
        aria-labelledby={labelId}
        aria-describedby={error ? errId : undefined}
        className={variant === 'chips' ? 'chips' : 'cats'}
      >
        {options.map((o) => {
          const pressed = o.value === value;
          return variant === 'chips' ? (
            <button key={o.value} type="button" className="chip" aria-pressed={pressed} onClick={() => onChange(o.value)}>
              {pressed && <Icon name="check" strokeWidth={3} />}
              {o.label}
            </button>
          ) : (
            <button key={o.value} type="button" className="cat" aria-pressed={pressed} onClick={() => onChange(o.value)}>
              <span className="cat-ico">{o.icon && <Icon name={o.icon} />}</span>
              <span className="cat-name">{o.label}</span>
              {o.descripcion && <span className="cat-desc">{o.descripcion}</span>}
              {pressed && (
                <span className="cat-check">
                  <StatusDot kind="ok" />
                </span>
              )}
            </button>
          );
        })}
      </div>
      {error && (
        <p id={errId} className="msg is-err" role="alert">
          <StatusDot kind="err" size={16} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
