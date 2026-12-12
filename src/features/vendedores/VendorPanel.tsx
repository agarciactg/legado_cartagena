/**
 * Panel del vendedor (solo rol "vendedor").
 * - Muestra el avance REAL del registro comercial: entrar con un proveedor no lo sustituye.
 * - Prepara la ubicación GPS: el vendedor comparte su posición solo al pulsar el botón;
 *   se guarda de forma privada y no se publica hasta que exista aprobación.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Badge } from '@/components/Feedback';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { AvisoNavegacion } from '@/features/auth/AuthNotices';
import { useSession } from '@/features/auth/session';
import { useRegistro } from '@/features/registro/store';
import { dentroDeCartagena, MENSAJE_GEO, obtenerPosicionActual, vendorLocation, type ErrorGeolocalizacion, type UbicacionGuardada } from '@/services';

const formatoHora = (d: Date) => d.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

function UbicacionGps() {
  const [ultima, setUltima] = useState<UbicacionGuardada | null>(null);
  const [estado, setEstado] = useState<'idle' | 'buscando' | 'ok'>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    vendorLocation.leerUltima().then((u) => vivo && setUltima(u)).catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, []);

  const compartir = async () => {
    setEstado('buscando');
    setError(null);
    try {
      const pos = await obtenerPosicionActual();
      if (!dentroDeCartagena(pos)) {
        setError('Tu ubicación actual está fuera de Cartagena. Compártela cuando estés en tu puesto del Malecón.');
        setEstado('idle');
        return;
      }
      await vendorLocation.actualizar(pos);
      setUltima({ ...pos, actualizadaEn: new Date() });
      setEstado('ok');
    } catch (e) {
      setError(typeof e === 'string' && e in MENSAJE_GEO ? MENSAJE_GEO[e as ErrorGeolocalizacion] : 'No pudimos guardar tu ubicación. Inténtalo de nuevo.');
      setEstado('idle');
    }
  };

  return (
    <section className="acct-sec" aria-labelledby="gps-t">
      <h2 id="gps-t" className="c-h2">Ubicación de tu puesto (GPS)</h2>
      <p className="note">
        Comparte tu posición cuando estés en tu puesto. Solo se toma al pulsar el botón (sin seguimiento) y queda privada:
        aparecerá en el mapa cuando tu solicitud esté aprobada.
      </p>
      {error && <Alert tone="err" role="alert"><p>{error}</p></Alert>}
      {estado === 'ok' && <Alert tone="ok" role="status"><p>Guardamos tu ubicación.</p></Alert>}
      {ultima && (
        <p className="note">
          <Icon name="mapPin" width={16} height={16} className="note-ico" />
          Última ubicación enviada{ultima.actualizadaEn ? ` el ${formatoHora(ultima.actualizadaEn)}` : ''} (precisión ±{ultima.precisionM} m).
        </p>
      )}
      <div>
        <Button variant="ghost" icon="mapPin" loading={estado === 'buscando'} loadingText="Obteniendo ubicación…" onClick={compartir}>
          {ultima ? 'Actualizar mi ubicación' : 'Compartir mi ubicación actual'}
        </Button>
      </div>
    </section>
  );
}

export function VendorPanel() {
  const { sesion, cerrarSesion } = useSession();
  const { solicitud } = useRegistro();
  const navigate = useNavigate();
  const enviado = sesion?.estadoRegistro === 'enviado';
  const numero = sesion?.numeroSolicitud ?? solicitud?.numero;

  return (
    <section className="placeholder pane-anim">
      <AvisoNavegacion />
      <header>
        <p className="eyebrow">Panel del vendedor</p>
        <h1 className="h1">Hola, {sesion?.nombre}</h1>
        <p className="lead">Aquí sigues tu registro y, una vez verificado, gestionarás tu negocio, tu código QR y tu ubicación en el mapa.</p>
      </header>

      {enviado ? (
        <Alert tone="info" title="Solicitud enviada: en revisión">
          <p>
            {numero ? <>Número <b>{numero}</b>. </> : null}La aprobación depende de la verificación de tus datos y tu carnet. Te avisaremos por correo.
          </p>
          {solicitud && <Link className="link" to="/registro/estado">Ver estado de la solicitud</Link>}
        </Alert>
      ) : (
        <Alert tone="warn" title="Tu registro comercial está pendiente">
          <p>Para aparecer en el mapa debes completar los 5 pasos: datos personales, negocio, ubicación y carnet. Tu cuenta sola no basta.</p>
          <p><Link className="btn btn--primary btn--sm" to="/registro">Completar registro <Icon name="arrowRight" className="arrow" /></Link></p>
        </Alert>
      )}

      <div className="panel-status">
        <Badge tone={enviado ? 'wait' : 'req'} icon={enviado ? 'clock' : 'alert'}>{enviado ? 'Verificación pendiente' : 'Registro incompleto'}</Badge>
      </div>

      {sesion?.simulada ? (
        <Alert tone="demo" title="Sesión simulada">
          <p>Esta sesión se creó con el control de demostración: no existe una cuenta real.</p>
        </Alert>
      ) : (
        vendorLocation.disponible && <UbicacionGps />
      )}

      <Alert tone="warn" title="Por definir">
        <p>La gestión comercial (productos, código QR) llegará en una próxima fase.</p>
      </Alert>

      <div className="panel-actions">
        {!sesion?.simulada && <Link className="btn btn--ghost" to="/cuenta"><Icon name="user" /> Mi cuenta</Link>}
        <Button variant="ghost" icon="login" onClick={async () => { await cerrarSesion(); navigate('/'); }}>
          Cerrar sesión
        </Button>
      </div>
    </section>
  );
}
