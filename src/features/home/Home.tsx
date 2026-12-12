/**
 * Página principal: una sola pantalla (sin scroll en móvil ni escritorio) para elegir
 * enseguida el camino: VENDEDOR o CONSUMIDOR. De fondo, la palenquera animada frente al
 * mar de Cartagena; y la entrada al chat de Eva.
 */
import { Link } from 'react-router-dom';
import { appConfig } from '@/config/appConfig';
import { Icon } from '@/components/Icon';
import { EscenaCartagena, Palenquera } from '@/components/Palenquera';
import { EvaChat } from '@/features/eva/EvaChat';
import { useSession } from '@/features/auth/session';

const onda = (y: number) => {
  let d = `M0 ${y}`;
  for (let x = 0; x < 1440; x += 120) d += ' q30 -10 60 0 t60 0';
  return d;
};

export function Home() {
  const { sesion } = useSession();
  const conCuenta = sesion && !sesion.simulada;

  return (
    <div className="home">
      <a className="skip-link" href="#contenido-home">Saltar al contenido</a>

      <header className="home-header">
        <Link to="/" className="logo-plate" aria-label={`${appConfig.appName}: inicio`}>
          <img src={appConfig.marca.logoPrincipal} alt={appConfig.appName} width={1600} height={532} />
        </Link>
        <nav aria-label="Principal" className="home-nav">
          <Link to="/explorar/mapa" className="home-nav-link only-wide">Mapa</Link>
          <Link to="/explorar/escanear" className="home-nav-link only-wide">Escanear QR</Link>
          {conCuenta ? (
            <Link to="/cuenta" className="home-nav-cta" aria-label={`Mi cuenta (${sesion.nombre})`}>
              <Icon name="user" />
              <span>{sesion.nombre.split(' ')[0]}</span>
            </Link>
          ) : (
            <Link to="/iniciar-sesion" className="home-nav-cta">
              <Icon name="login" />
              <span>Entrar</span>
            </Link>
          )}
        </nav>
      </header>

      <div className="home-escena" role="img" aria-label="Ilustración: una palenquera con su ponchera de frutas frente al mar de Cartagena">
        <EscenaCartagena />
        <Palenquera className="home-palenquera" />
      </div>

      <main id="contenido-home" className="home-panel">
        <svg className="home-ondas" viewBox="0 0 1440 34" preserveAspectRatio="none" aria-hidden="true">
          <path d={onda(12)} stroke="var(--red)" />
          <path d={onda(21)} stroke="var(--yellow)" />
          <path d={onda(30)} stroke="var(--green)" />
        </svg>

        <div className="home-panel-in">
          <span className="hero-chip">
            <Icon name="sun" />
            {appConfig.ciudad} · Colombia
          </span>
          <h1 className="hero-title">
            <span>Cartagena</span>, puesto a puesto.
          </h1>
          <p className="hero-lead">Conoce y verifica a los vendedores de la ciudad, o registra tu negocio en pocos pasos.</p>

          <div className="paths" role="group" aria-label="Elige cómo quieres entrar">
            <Link to="/vendedores" className="path path--seller">
              <span className="path-ico"><Icon name="store" /></span>
              <span className="path-body">
                <span className="path-title">Soy vendedor</span>
                <span className="path-text">Registra tu negocio o entra a tu panel.</span>
              </span>
              <Icon name="arrowRight" className="path-arrow" />
            </Link>
            <Link to="/explorar" className="path path--buyer">
              <span className="path-ico"><Icon name="qr" /></span>
              <span className="path-body">
                <span className="path-title">Soy consumidor</span>
                <span className="path-text">Sin cuenta: escanea un QR o mira el mapa.</span>
              </span>
              <Icon name="arrowRight" className="path-arrow" />
            </Link>
          </div>

          <EvaChat variante="home" />

          <nav aria-label="Información legal" className="home-legal">
            <Link to="/legal/terminos">Términos</Link>
            <Link to="/legal/datos">Tratamiento de datos</Link>
            <Link to="/ayuda">Ayuda</Link>
          </nav>
        </div>
      </main>
    </div>
  );
}
