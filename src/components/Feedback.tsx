/** Alertas, badges y casillas: piezas pequeñas de feedback. */
import type { InputHTMLAttributes, ReactNode } from 'react';
import { forwardRef } from 'react';
import { Icon, StatusDot, type IconName } from './Icon';

type AlertTone = 'info' | 'warn' | 'err' | 'ok' | 'demo';
const alertIcon: Record<AlertTone, IconName> = { info: 'info', warn: 'warning', err: 'alert', ok: 'shield', demo: 'info' };

export function Alert({ tone = 'info', title, children, role, className = '' }: { tone?: AlertTone; title?: string; children?: ReactNode; role?: 'alert' | 'status'; className?: string }) {
  return (
    <div className={`alert alert--${tone} ${className}`} role={role}>
      <Icon name={alertIcon[tone]} />
      <div className="alert-body">
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </div>
  );
}

type BadgeTone = 'req' | 'opt' | 'ok' | 'wait' | 'err' | 'info';
export function Badge({ tone, icon, children }: { tone: BadgeTone; icon?: IconName; children: ReactNode }) {
  return (
    <span className={`badge badge--${tone}`}>
      {icon && <Icon name={icon} />}
      {children}
    </span>
  );
}

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string;
  children: ReactNode;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(({ id, children, error, ...rest }, ref) => (
  <div className="check-wrap">
    <label className="check" htmlFor={id}>
      <input ref={ref} id={id} type="checkbox" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
      <span>{children}</span>
    </label>
    {error && (
      <p id={`${id}-error`} className="msg is-err" role="alert">
        <StatusDot kind="err" size={16} />
        <span>{error}</span>
      </p>
    )}
  </div>
));
Checkbox.displayName = 'Checkbox';
