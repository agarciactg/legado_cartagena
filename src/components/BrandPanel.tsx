/**
 * Panel de marca: ilustración de Cartagena + logotipo oficial + mensaje de bienvenida.
 * En escritorio ocupa el 45 % izquierdo; en tablet y móvil se convierte en cabecera.
 */
import { Link } from 'react-router-dom';
import { appConfig } from '@/config/appConfig';
import { Icon } from './Icon';

/** Onda repetible (periodo 120 px) para animar con translateX sin cortes. */
const wave = (y: number, amp: number) => {
  let d = `M0 ${y}`;
  for (let x = 0; x < 1440; x += 120) d += ` q30 ${-amp} 60 0 t60 0`;
  return d;
};

export function BrandPanel() {
  const { marca, appName, lugar, eslogan } = appConfig;
  return (
    <aside className="brand" aria-label={`${appName} · ${lugar}`}>
      <img className="brand-photo" src={marca.imagenMalecon} alt={marca.imagenMaleconAlt} />
      <div className="brand-shade" aria-hidden="true" />
      <div className="brand-in">
        <div className="brand-top">
          <Link to="/" className="brand-logo" aria-label={`${appName}: ir al inicio`}>
            <img src={marca.logoPrincipal} alt={appName} width={1600} height={532} />
          </Link>
          <span className="brand-tag">Registro de vendedores</span>
        </div>

        <div>
          <span className="brand-chip">
            <Icon name="sun" />
            {lugar}
          </span>
          <p className="brand-title">
            ¡Bienvenido a <span>Cartagena!</span>
          </p>
          <p className="brand-sub">Conecta tu negocio con {appConfig.ciudad}.</p>
          <p className="brand-text">Regístrate en pocos pasos y haz parte de nuestra comunidad de vendedores.</p>

          <svg className="brand-waves" viewBox="0 0 600 26" preserveAspectRatio="none" aria-hidden="true">
            <g><path d={wave(6, 5)} fill="none" stroke="var(--red)" strokeWidth="2.5" strokeLinecap="round" /></g>
            <g><path d={wave(13, 5)} fill="none" stroke="var(--yellow)" strokeWidth="2.5" strokeLinecap="round" /></g>
            <g><path d={wave(20, 5)} fill="none" stroke="#2FB38A" strokeWidth="2.5" strokeLinecap="round" /></g>
          </svg>

          <p className="brand-foot">
            <span>{eslogan}</span>
            {marca.imagenEsProvisional && <span className="brand-note">Ilustración provisional</span>}
          </p>
        </div>
      </div>
    </aside>
  );
}
