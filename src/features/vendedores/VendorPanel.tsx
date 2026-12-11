/** Panel del vendedor: solo accesible con sesión de rol "vendedor". El panel comercial es una fase posterior. */
import { useNavigate } from 'react-router-dom';
import { Alert } from '@/components/Feedback';
import { Button } from '@/components/Button';
import { useSession } from '@/features/auth/session';

export function VendorPanel() {
  const { sesion, cerrarSesion } = useSession();
  const navigate = useNavigate();
  return (
    <section className="placeholder pane-anim">
      <header>
        <p className="eyebrow">Panel del vendedor</p>
        <h1 className="h1">Hola, {sesion?.nombre}</h1>
        <p className="lead">Aquí podrás gestionar tu negocio, tu código QR y tu ubicación en el mapa.</p>
      </header>
      <Alert tone="warn" title="Por definir">
        <p>El panel comercial llegará en una próxima fase y requiere el servicio de autenticación.</p>
      </Alert>
      {sesion?.simulada && (
        <Alert tone="demo" title="Sesión simulada">
          <p>Esta sesión se creó con el control de demostración: no existe una cuenta real.</p>
        </Alert>
      )}
      <div>
        <Button variant="ghost" icon="login" onClick={async () => { await cerrarSesion(); navigate('/'); }}>
          Cerrar sesión
        </Button>
      </div>
    </section>
  );
}
