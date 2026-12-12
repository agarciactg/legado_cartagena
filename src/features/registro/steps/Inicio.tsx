import { Link, useNavigate } from 'react-router-dom';
import { useConCuenta, useSession } from '@/features/auth/session';
import { authService } from '@/services';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useRegistro } from '../store';
import { STEPS, primerPasoIncompleto } from '../steps';

const descripciones = [
  'Tu nombre, documento y datos de contacto',
  'Qué vendes y cómo trabajas',
  'El sector y la referencia de tu puesto',
  'Fotos de tu carnet de vendedor',
  'Revisas todo y envías tu solicitud',
];

export function Inicio() {
  const navigate = useNavigate();
  const { draft, reiniciar } = useRegistro();
  const enCurso = Boolean(draft.personal.nombreCompleto || draft.personal.correo);
  const conCuenta = useConCuenta();
  const { sesion } = useSession();

  return (
    <div className="pane pane-anim">
      <header>
        <p className="eyebrow">Vendedores de Cartagena</p>
        <h1 className="h1">Crea tu registro de vendedor</h1>
        <p className="lead">
          Regístrate para que tu negocio haga parte de la comunidad de vendedores de Cartagena. Te tomará unos minutos y, al final, una persona
          revisará tu solicitud.
        </p>
      </header>

      <section aria-labelledby="pasos-titulo">
        <h2 id="pasos-titulo" className="sr-only">
          Los 5 pasos del registro
        </h2>
        <ol className="overview">
          {STEPS.map((s, i) => (
            <li key={s.key}>
              <span className="ov-num" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <b>{s.title}</b>
                <span>{descripciones[i]}</span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="need" aria-labelledby="ten-a-mano">
        <h2 id="ten-a-mano">Ten a mano</h2>
        <ul>
          <li><Icon name="idCard" /> Tu documento de identidad</li>
          <li><Icon name="camera" /> Tu carnet de vendedor, si lo tienes</li>
          <li><Icon name="phone" /> Tu número de celular</li>
          <li><Icon name="file" /> Un correo electrónico activo</li>
        </ul>
      </section>

      {conCuenta ? (
        <p className="note">
          <Icon name="user" width={16} height={16} className="note-ico" />
          Registrándote con la cuenta de <b>{sesion?.correo ?? sesion?.nombre}</b>. No te pediremos contraseña.
        </p>
      ) : (
        authService.disponible && (
          <p className="note">
            <Icon name="info" width={16} height={16} className="note-ico" />
            Tu acceso se crea en el paso 1 con tu correo y una contraseña. ¿Prefieres Google, Microsoft o Facebook?{' '}
            <Link className="link" to="/crear-cuenta?tipo=vendedor">Crea tu acceso con un proveedor</Link> y luego completa estos mismos pasos.
          </p>
        )
      )}

      <div className="actions">
        {enCurso && (
          <button type="button" className="btn btn-back" onClick={reiniciar}>
            <Icon name="refresh" />
            Empezar de nuevo
          </button>
        )}
        <p className="actions-hint">{enCurso ? 'Tienes un registro en curso' : 'Sin costo · Toma unos minutos'}</p>
        <Button arrow onClick={() => navigate(STEPS[enCurso ? primerPasoIncompleto(draft, conCuenta) : 0].path)}>
          {enCurso ? 'Continuar registro' : 'Comenzar registro'}
        </Button>
      </div>
    </div>
  );
}
