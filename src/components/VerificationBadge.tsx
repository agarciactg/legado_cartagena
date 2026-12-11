import { appConfig } from '@/config/appConfig';
import type { EstadoVerificacion } from '@/features/consumidor/types';
import { Icon } from './Icon';

/** Insignia pública de verificación: verde con sello = verificado · amarilla con reloj = pendiente. */
export function VerificationBadge({ estado, size = 'md' }: { estado: EstadoVerificacion; size?: 'md' | 'lg' }) {
  const ok = estado === 'verificado';
  return (
    <span className={`vbadge vbadge--${ok ? 'ok' : 'wait'} ${size === 'lg' ? 'vbadge--lg' : ''}`}>
      <Icon name={ok ? 'badgeCheck' : 'clock'} />
      {ok ? appConfig.verificacion.etiquetaVerificado : appConfig.verificacion.etiquetaPendiente}
    </span>
  );
}

export function DemoTag() {
  return <span className="demo-pill">Ejemplo ficticio</span>;
}
