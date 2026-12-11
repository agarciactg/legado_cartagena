import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'text' | 'dark';
  size?: 'md' | 'sm';
  block?: boolean;
  loading?: boolean;
  loadingText?: string;
  icon?: IconName;
  /** Flecha que se desplaza en hover (CTA). */
  arrow?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  block,
  loading,
  loadingText,
  icon,
  arrow,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  const cls = ['btn', `btn--${variant}`, size === 'sm' && 'btn--sm', block && 'btn--block', loading && 'is-loading', className]
    .filter(Boolean)
    .join(' ');
  return (
    <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? (
        <>
          <span className={variant === 'primary' || variant === 'dark' ? 'spinner' : 'spinner spinner--dark'} aria-hidden="true" />
          {loadingText ?? children}
        </>
      ) : (
        <>
          {icon && <Icon name={icon} />}
          {children}
          {arrow && <Icon name="arrowRight" className="arrow" />}
        </>
      )}
    </button>
  );
}
