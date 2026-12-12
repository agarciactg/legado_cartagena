/**
 * Entrada del botón "Soy vendedor".
 * - Con sesión de vendedor → panel.
 * - Sin sesión → registrarse o iniciar sesión (y retomar un registro en curso).
 */
import { Link, Navigate } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { appConfig } from '@/config/appConfig';
import { CargandoSesion, useSession } from '@/features/auth/session';
import { useRegistro } from '@/features/registro/store';
import { authService } from '@/services';

export function VendorGateway() {
  const { cargando, sesion, simularVendedor } = useSession();
  const { draft, solicitud } = useRegistro();

  if (cargando) return <CargandoSesion />;
  if (sesion?.rol === 'vendedor') return <Navigate to="/vendedor/panel" replace />;

  const enCurso = !solicitud && Boolean(draft.personal.nombreCompleto || draft.personal.correo);

  return (
    <div className="pane pane-anim">
      <header>
        <p className="eyebrow">Vendedores del Malecón del Mar</p>
        <h1 className="h1">Haz visible tu negocio</h1>
        <p className="lead">Regístrate para aparecer en el mapa y tener tu código QR una vez verificado. Si ya tienes cuenta, inicia sesión.</p>
      </header>

      {solicitud && (
        <Link to="/registro/estado" className="gw-banner">
          <Icon name="clock" />
          <span><b>Ya enviaste una solicitud</b> ({solicitud.numero}). Consulta su estado.</span>
          <Icon name="arrowRight" />
        </Link>
      )}

      <div className="gw-options">
        <Link to="/registro" className="gw-option gw-option--main">
          <span className="gw-ico"><Icon name="store" /></span>
          <span className="gw-t">{enCurso ? 'Continuar mi registro' : 'Registrarme'}</span>
          <span className="gw-d">{enCurso ? 'Tienes un registro a medias en este dispositivo.' : 'Es gratis y toma unos minutos. Necesitas tu documento y, si lo tienes, tu carnet.'}</span>
          <span className="gw-go">{enCurso ? 'Continuar' : 'Empezar'} <Icon name="arrowRight" /></span>
        </Link>
        <Link to="/iniciar-sesion?tipo=vendedor" className="gw-option">
          <span className="gw-ico gw-ico--alt"><Icon name="login" /></span>
          <span className="gw-t">Ya tengo cuenta</span>
          <span className="gw-d">Entra a tu panel de vendedor.</span>
          <span className="gw-go">Iniciar sesión <Icon name="arrowRight" /></span>
        </Link>
      </div>

      {authService.disponible && !enCurso && (
        <p className="note">
          <Icon name="info" width={16} height={16} className="note-ico" />
          ¿Prefieres entrar con Google, Microsoft o Facebook? <Link className="link" to="/crear-cuenta?tipo=vendedor">Crea tu acceso con un proveedor</Link>. Igual tendrás que completar el registro de 5 pasos.
        </p>
      )}

      <p className="note">
        ¿Solo quieres conocer a los vendedores? <Link className="link" to="/explorar">Entra como consumidor</Link>, sin cuenta.
      </p>

      {appConfig.showDevTools && simularVendedor && (
        <div className="demo-tools demo-tools--left">
          <span className="demo-tag">Demo</span>
          <button type="button" onClick={simularVendedor}>Simular sesión de vendedor</button>
        </div>
      )}
    </div>
  );
}
