/** Estructura del área de consumidores: acceso libre, sin cuenta ni sesión. */
import { Link, NavLink, Outlet } from 'react-router-dom';
import { appConfig } from '@/config/appConfig';
import { Icon } from '@/components/Icon';
import { SiteFooter } from '@/components/SiteFooter';
import { usandoServiciosSimulados } from '@/services';

export function ConsumerLayout() {
  return (
    <div className="consumer">
      <a className="skip-link" href="#contenido-explorar">Saltar al contenido</a>
      <header className="c-header">
        <div className="c-header-in">
          <Link to="/" className="logo-plate logo-plate--sm" aria-label={`${appConfig.appName}: inicio`}>
            <img src={appConfig.marca.logoPrincipal} alt={appConfig.appName} width={1600} height={532} />
          </Link>
          <nav aria-label="Explorar" className="c-tabs">
            <NavLink to="/explorar" end className="c-tab"><Icon name="home" /><span>Explorar</span></NavLink>
            <NavLink to="/explorar/escanear" className="c-tab"><Icon name="scan" /><span>Escanear</span></NavLink>
            <NavLink to="/explorar/mapa" className="c-tab"><Icon name="map" /><span>Mapa</span></NavLink>
          </nav>
          <Link to="/vendedores" className="c-seller-link">¿Vendes en el Malecón?</Link>
        </div>
      </header>

      <main id="contenido-explorar" className="c-main">
        {usandoServiciosSimulados && (
          <p className="demo-banner" role="note">
            <b>Modo demostración</b> Los vendedores que ves son ejemplos ficticios: aún no hay un directorio real conectado.
          </p>
        )}
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
