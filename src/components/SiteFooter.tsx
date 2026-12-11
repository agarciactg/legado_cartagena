import { Link } from 'react-router-dom';
import { appConfig } from '@/config/appConfig';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-in">
        <div className="site-footer-brand">
          <Link to="/" className="logo-plate" aria-label={`${appConfig.appName}: ir al inicio`}>
            <img src={appConfig.marca.logoPrincipal} alt={appConfig.appName} width={1600} height={532} />
          </Link>
          <p>{appConfig.eslogan}</p>
        </div>
        <nav aria-label="Enlaces del sitio" className="site-footer-links">
          <Link to="/explorar">Explorar vendedores</Link>
          <Link to="/vendedores">Soy vendedor</Link>
          <Link to="/legal/terminos">Términos y condiciones</Link>
          <Link to="/legal/datos">Tratamiento de datos</Link>
          <Link to="/ayuda">Ayuda</Link>
        </nav>
      </div>
      <svg className="footer-waves" viewBox="0 0 1200 16" preserveAspectRatio="none" aria-hidden="true">
        <rect width="400" height="16" fill="var(--red)" />
        <rect x="400" width="400" height="16" fill="var(--yellow)" />
        <rect x="800" width="400" height="16" fill="var(--green)" />
      </svg>
    </footer>
  );
}
