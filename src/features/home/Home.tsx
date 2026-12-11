/**
 * Página principal: presenta los dos caminos de la plataforma, VENDEDORES y CONSUMIDORES.
 */
import type { CSSProperties, ElementType, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { appConfig } from '@/config/appConfig';
import { Icon } from '@/components/Icon';
import { SiteFooter } from '@/components/SiteFooter';
import { VerificationBadge } from '@/components/VerificationBadge';
import { useReveal } from '@/hooks/useReveal';

const MARQUESINA = ['Frutas y jugos', 'Artesanías', 'Cocadas', 'Raspao', 'Gafas y accesorios', 'Fotos al atardecer', 'Agua de coco', 'Sombreros', 'Recuerdos'];

/** Onda repetible (periodo 120) para el divisor animado. */
const onda = (y: number) => {
  let d = `M0 ${y}`;
  for (let x = 0; x < 1560; x += 120) d += ' q30 -6 60 0 t60 0';
  return d;
};

function Reveal({ as: Tag = 'div', className = '', style, children }: { as?: ElementType; className?: string; style?: CSSProperties; children: ReactNode }) {
  const ref = useReveal<HTMLElement>();
  return (
    <Tag ref={ref} className={`reveal ${className}`} style={style}>
      {children}
    </Tag>
  );
}

function HomeHeader() {
  return (
    <header className="home-header">
      <Link to="/" className="logo-plate" aria-label={`${appConfig.appName}: inicio`}>
        <img src={appConfig.marca.logoPrincipal} alt={appConfig.appName} width={1600} height={532} />
      </Link>
      <nav aria-label="Principal" className="home-nav">
        <Link to="/explorar/mapa" className="home-nav-link only-wide">Mapa</Link>
        <Link to="/explorar/escanear" className="home-nav-link only-wide">Escanear QR</Link>
        <Link to="/vendedores" className="home-nav-cta">
          <Icon name="login" />
          <span>Vendedores</span>
        </Link>
      </nav>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <img className="hero-photo" src={appConfig.marca.imagenMalecon} alt={appConfig.marca.imagenMaleconAlt} />
      <div className="hero-shade" aria-hidden="true" />
      <HomeHeader />

      <div className="hero-in">
        <span className="hero-chip">
          <Icon name="sun" />
          {appConfig.lugar} · {appConfig.ciudad}
        </span>
        <h1 id="hero-title" className="hero-title">
          El comercio del <span>Malecón</span>, puesto a puesto.
        </h1>
        <p className="hero-lead">
          Conoce a los vendedores del Malecón del Mar: escanea su código, encuéntralos en el mapa y comprueba si su negocio está
          verificado. Y si vendes aquí, registra tu negocio en pocos pasos.
        </p>

        <div className="paths" role="group" aria-label="Elige cómo quieres entrar">
          <Link to="/vendedores" className="path path--seller">
            <span className="path-ico"><Icon name="store" /></span>
            <span className="path-body">
              <span className="path-kicker">Registro en 5 pasos</span>
              <span className="path-title">Soy vendedor</span>
              <span className="path-text">Regístrate o inicia sesión para hacer visible tu negocio.</span>
            </span>
            <Icon name="arrowRight" className="path-arrow" />
          </Link>
          <Link to="/explorar" className="path path--buyer">
            <span className="path-ico"><Icon name="qr" /></span>
            <span className="path-body">
              <span className="path-kicker">Sin cuenta · Gratis</span>
              <span className="path-title">Soy consumidor</span>
              <span className="path-text">Entra directo: escanea un QR o explora el mapa.</span>
            </span>
            <Icon name="arrowRight" className="path-arrow" />
          </Link>
        </div>
      </div>

      <svg className="hero-waves" viewBox="0 0 1440 30" preserveAspectRatio="none" aria-hidden="true">
        <g><path d={onda(8)} stroke="var(--red)" /></g>
        <g><path d={onda(16)} stroke="var(--yellow)" /></g>
        <g><path d={onda(24)} stroke="var(--green)" /></g>
      </svg>
    </section>
  );
}

function Marquesina() {
  const items = [...MARQUESINA, ...MARQUESINA];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {items.map((t, i) => (
          <span key={i}>
            {t}
            <i />
          </span>
        ))}
      </div>
    </div>
  );
}

function ParaConsumidores() {
  return (
    <section className="home-sec" aria-labelledby="sec-consumidores">
      <Reveal className="home-sec-head">
        <p className="eyebrow">Para quien visita</p>
        <h2 id="sec-consumidores" className="home-h2">Sabe a quién le compras</h2>
        <p className="lead">No necesitas cuenta. Dos formas de conocer a los vendedores del Malecón.</p>
      </Reveal>

      <div className="features">
        <Reveal as="article" className="feature">
          <div className="feature-art feature-art--qr" aria-hidden="true">
            <div className="phone">
              <div className="phone-screen">
                <span className="scan-frame"><i /><i /><i /><i /></span>
                <Icon name="qr" strokeWidth={1.6} />
                <span className="scan-line" />
              </div>
            </div>
          </div>
          <div className="feature-body">
            <h3>Escanea el código QR</h3>
            <p>Apunta la cámara al QR del puesto y mira el nombre del negocio, lo que ofrece y si está verificado.</p>
            <Link to="/explorar/escanear" className="btn btn--dark">
              <Icon name="scan" /> Escanear ahora
            </Link>
          </div>
        </Reveal>

        <Reveal as="article" className="feature">
          <div className="feature-art feature-art--map" aria-hidden="true">
            <svg viewBox="0 0 320 180" preserveAspectRatio="none">
              <rect width="320" height="180" fill="#F3E7C8" />
              <path d="M0 0h320v70c-40 10-70 26-120 26S120 80 70 88 20 96 0 96z" fill="#BFE6E0" />
              <path d="M0 112c40 0 70-12 120-20s90 10 130 4 50-14 70-18" stroke="var(--deep)" strokeWidth="9" fill="none" strokeLinecap="round" />
            </svg>
            <span className="mini-pin mini-pin--ok" style={{ left: '22%', top: '52%' }} />
            <span className="mini-pin mini-pin--wait" style={{ left: '50%', top: '46%' }} />
            <span className="mini-pin mini-pin--ok" style={{ left: '78%', top: '50%' }} />
          </div>
          <div className="feature-body">
            <h3>Explora el mapa del Malecón</h3>
            <p>Ubica los puestos por zona y distingue de un vistazo quién ya está verificado y quién está en trámite.</p>
            <Link to="/explorar/mapa" className="btn btn--dark">
              <Icon name="map" /> Ver el mapa
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function ParaVendedores() {
  const pasos = [
    { icon: 'user' as const, t: 'Regístrate', d: 'Tus datos, tu negocio y dónde trabajas. Desde el celular.' },
    { icon: 'idCard' as const, t: 'Sube tu carnet', d: 'Una persona revisa tu documento. Si no lo tienes, te orientamos.' },
    { icon: 'badgeCheck' as const, t: 'Hazte visible', d: 'Con tu verificación, apareces en el mapa con tu sello y tu código QR.' },
  ];
  return (
    <section className="home-sellers" aria-labelledby="sec-vendedores">
      <div className="home-sellers-in">
        <Reveal className="home-sec-head home-sec-head--light">
          <p className="eyebrow eyebrow--light">Para quien vende</p>
          <h2 id="sec-vendedores" className="home-h2">Tu puesto, visible para todo el Malecón</h2>
        </Reveal>
        <ol className="seller-steps">
          {pasos.map((p, i) => (
            <Reveal as="li" key={p.t} style={{ transitionDelay: `${i * 80}ms` }}>
              <span className="seller-step-n">{i + 1}</span>
              <Icon name={p.icon} />
              <b>{p.t}</b>
              <span>{p.d}</span>
            </Reveal>
          ))}
        </ol>
        <div className="home-sellers-cta">
          <Link to="/registro" className="btn btn--primary">
            Registrar mi negocio <Icon name="arrowRight" className="arrow" />
          </Link>
          <Link to="/iniciar-sesion" className="btn btn--on-dark">
            Ya tengo cuenta
          </Link>
        </div>
      </div>
    </section>
  );
}

function Confianza() {
  return (
    <section className="home-sec" aria-labelledby="sec-insignias">
      <Reveal className="trust">
        <div>
          <p className="eyebrow">Transparencia</p>
          <h2 id="sec-insignias" className="home-h2">Dos insignias, sin letra pequeña</h2>
          <p className="lead">
            Mostramos el estado real de cada vendedor. Un registro nuevo nunca aparece como verificado hasta que la{' '}
            {appConfig.verificacion.entidad} lo confirme.
          </p>
        </div>
        <ul className="trust-list">
          <li>
            <VerificationBadge estado="verificado" />
            <span>Negocio con verificación confirmada por la entidad autorizada.</span>
          </li>
          <li>
            <VerificationBadge estado="pendiente" />
            <span>Registrado en la plataforma, con la verificación todavía en trámite.</span>
          </li>
        </ul>
      </Reveal>
    </section>
  );
}

export function Home() {
  return (
    <div className="home">
      <a className="skip-link" href="#contenido-home">Saltar al contenido</a>
      <Hero />
      <Marquesina />
      <main id="contenido-home">
        <ParaConsumidores />
        <ParaVendedores />
        <Confianza />
      </main>
      <SiteFooter />
    </div>
  );
}
