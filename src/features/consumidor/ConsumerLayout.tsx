/** Estructura del área de consumidores: acceso libre, sin cuenta ni sesión. */
import { Link, NavLink, Outlet } from 'react-router-dom';
import { appConfig } from '@/config/appConfig';
import { Icon } from '@/components/Icon';
import { SiteFooter } from '@/components/SiteFooter';
import { usandoServiciosSimulados } from '@/services';
import { useSession } from '@/features/auth/session';
import { AvisoNavegacion } from '@/features/auth/AuthNotices';
import { EvaChat } from '@/features/eva/EvaChat';

export function ConsumerLayout() {
  const { sesion } = useSession();
  const conCuenta = sesion && !sesion.simulada;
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
          <div className="c-header-links">
            {conCuenta ? (
              <Link to="/cuenta" className="c-account" aria-label={`Mi cuenta (${sesion.nombre})`}>
                <Icon name="user" /><span>{sesion.nombre.split(' ')[0]}</span>
              </Link>
            ) : (
              <Link to="/iniciar-sesion?volver=/explorar" className="c-account"><Icon name="login" /><span>Entrar</span></Link>
            )}
            <Link to="/vendedores" className="c-seller-link">¿Vendes en Cartagena?</Link>
          </div>
        </div>
      </header>

      <main id="contenido-explorar" className="c-main">
        <AvisoNavegacion />
        {usandoServiciosSimulados && (
          <p className="demo-banner" role="note">
            <b>Modo demostración</b> Los vendedores que ves son ejemplos ficticios: aún no hay un directorio real conectado.
          </p>
        )}
        <Outlet />
      </main>
      <SiteFooter />
      <EvaChat variante="flotante" />
    </div>
  );
}
