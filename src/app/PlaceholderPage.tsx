/**
 * Páginas cuyo contenido depende de decisiones pendientes (ver PENDIENTES.md).
 * Funcionan (se puede entrar y volver) y dicen con honestidad qué falta.
 */
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Alert } from '@/components/Feedback';

const CONTENIDO = {
  login: {
    eyebrow: 'Acceso de vendedores',
    title: 'Iniciar sesión',
    text: 'El acceso con cuenta llegará cuando se conecte el servicio de autenticación. Por ahora puedes completar tu registro.',
    pending: 'Servicio de autenticación por conectar.',
  },
  terminos: {
    eyebrow: 'Documento legal',
    title: 'Términos y condiciones',
    text: '[Texto legal por definir]',
    pending: 'El texto definitivo de los términos y condiciones está pendiente de aprobación.',
  },
  datos: {
    eyebrow: 'Documento legal',
    title: 'Política de tratamiento de datos',
    text: '[Texto legal por definir]. Mientras tanto: en esta versión de demostración tus datos y fotos solo permanecen en este navegador y no se envían a ningún servidor.',
    pending: 'La política de tratamiento de datos definitiva está pendiente de aprobación.',
  },
  ayuda: {
    eyebrow: 'Orientación',
    title: 'Solicitar orientación',
    text: 'Aquí encontrarás los canales para recibir orientación sobre tu registro y el carnet de vendedor.',
    pending: 'Canales de atención y entidad responsable por definir.',
  },
} as const;

export type PlaceholderKind = keyof typeof CONTENIDO;

export function PlaceholderPage({ kind }: { kind: PlaceholderKind }) {
  const navigate = useNavigate();
  const c = CONTENIDO[kind];
  return (
    <section className="placeholder pane-anim">
      <header>
        <p className="eyebrow">{c.eyebrow}</p>
        <h1 className="h1">{c.title}</h1>
        <p className="lead">{c.text}</p>
      </header>
      <Alert tone="warn" title="Por definir">
        <p>{c.pending}</p>
      </Alert>
      <div>
        <Button variant="ghost" icon="arrowLeft" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/registro'))}>
          Volver
        </Button>
      </div>
    </section>
  );
}
