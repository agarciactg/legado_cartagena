/** Controles de formulario sobre <FormField>. Pensados para `register()` de React Hook Form. */
import { forwardRef, useState, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { FormField, describedBy, type FieldStatus } from './FormField';
import { Icon } from './Icon';
import type { Opcion } from '@/features/registro/catalogs';

interface Common extends FieldStatus {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  hint?: string;
  pending?: string;
  className?: string;
}

const a11y = (p: Common) => ({
  id: p.id,
  'aria-invalid': p.error ? true : undefined,
  'aria-required': p.required || undefined,
  'aria-describedby': describedBy(p.id, p),
});

const split = <T extends Common>(props: T) => {
  const { id, label, required, optional, hint, pending, className, error, valid, ...rest } = props;
  return { common: { id, label, required, optional, hint, pending, className, error, valid }, rest };
};

type TextFieldProps = Common & Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'required'>;

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>((props, ref) => {
  const { common, rest } = split(props);
  return (
    <FormField {...common} control={rest.type === 'date' ? 'date' : 'text'}>
      <input ref={ref} className="input" {...a11y(common)} {...rest} />
    </FormField>
  );
});
TextField.displayName = 'TextField';

export const PhoneField = forwardRef<HTMLInputElement, TextFieldProps>((props, ref) => {
  const { common, rest } = split(props);
  return (
    <FormField {...common} control="prefix">
      <span className="prefix" aria-hidden="true">+57</span>
      <input ref={ref} className="input" type="tel" inputMode="tel" autoComplete="tel-national" {...a11y(common)} {...rest} />
    </FormField>
  );
});
PhoneField.displayName = 'PhoneField';

type PasswordFieldProps = TextFieldProps & { after?: ReactNode };

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(({ after, ...props }, ref) => {
  const [visible, setVisible] = useState(false);
  const { common, rest } = split(props);
  return (
    <FormField {...common} control="pw" after={after}>
      <input ref={ref} className="input" type={visible ? 'text' : 'password'} {...a11y(common)} {...rest} />
      <button
        type="button"
        className="eye"
        aria-pressed={visible}
        aria-label={visible ? `Ocultar ${common.label.toLowerCase()}` : `Mostrar ${common.label.toLowerCase()}`}
        onClick={() => setVisible((v) => !v)}
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} />
        <span aria-hidden="true">{visible ? 'Ocultar' : 'Mostrar'}</span>
      </button>
    </FormField>
  );
});
PasswordField.displayName = 'PasswordField';

type SelectFieldProps = Common &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'required'> & {
    options: Opcion[];
    placeholder?: string;
    isEmpty?: boolean;
  };

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>((props, ref) => {
  const { options, placeholder = 'Selecciona una opción', isEmpty, ...others } = props;
  const { common, rest } = split(others);
  return (
    <FormField {...common} control="select">
      <select ref={ref} className={`input ${isEmpty ? 'is-empty' : ''}`} {...a11y(common)} {...rest}>
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FormField>
  );
});
SelectField.displayName = 'SelectField';

type TextAreaFieldProps = Common &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'required'> & { maxChars?: number; length?: number };

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>((props, ref) => {
  const { maxChars, length = 0, ...others } = props;
  const { common, rest } = split(others);
  const counter =
    maxChars !== undefined ? (
      <p className={`counter ${length > maxChars ? 'is-over' : ''}`} aria-live="polite">
        {length} / {maxChars}
        <span className="sr-only"> caracteres</span>
      </p>
    ) : null;
  return (
    <FormField {...common} control="area" after={counter}>
      <textarea ref={ref} className="input" {...a11y(common)} {...rest} />
    </FormField>
  );
});
TextAreaField.displayName = 'TextAreaField';
