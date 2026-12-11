/** Pantalla de estado de la solicitud (un componente, 5 variantes). */
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Badge } from '@/components/Feedback';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { StatusTimeline } from '@/components/StatusTimeline';
import { appConfig } from '@/config/appConfig';
import { useRegistro } from '../store';
import { BASE, STEPS } from '../steps';
import type { EstadoSolicitud as Estado } from '../types';
import { ESTADOS, VARIANTES } from './variants';

const NUMERO_DEMO = 'MDM-2026-000123';

export function EstadoSolicitud() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { solicitud, reiniciar } = useRegistro();

  // En desarrollo se puede previsualizar cada variante con ?estado=...
  const forzado = appConfig.showDevTools ? (params.get('estado') as Estado | null) : null;
  const estado: Estado | null = forzado && ESTADOS.includes(forzado) ? forzado : solicitud?.estado ?? null;
  if (!estado) return <Navigate to={BASE} replace />;

  const v = VARIANTES[estado];
  const numero = solicitud?.numero ?? NUMERO_DEMO;
  const simulada = solicitud?.simulada ?? true;

  return (
    <section className="status" aria-labelledby="estado-titulo">
      {appConfig.showDevTools && (
        <nav className="dev-variants" aria-label="Variantes de estado (desarrollo)">
          <span className="demo-tag">Dev</span>
          {ESTADOS.map((e) => (
            <Link key={e} to={`?estado=${e}`} aria-current={e === estado ? 'true' : undefined}>
              {e}
            </Link>
          ))}
        </nav>
      )}

      <span className="status-ico" style={{ background: v.iconBg, color: v.iconColor }} aria-hidden="true">
        <Icon name={v.icon} strokeWidth={2.5} />
      </span>

      <header>
        <p className="eyebrow">{v.eyebrow}</p>
        <h1 className="h1" id="estado-titulo">{v.title}</h1>
        <p className="lead">{v.text}</p>
      </header>

      <div className="ref">
        <div>
          <small>Número de solicitud{simulada ? ' (ficticio)' : ''}</small>
          <b>{numero}</b>
        </div>
        <Badge tone={v.badge.tone}>{v.badge.text}</Badge>
      </div>

      {solicitud?.revisionManual && estado === 'recibida' && (
        <Alert tone="info" title="Revisión manual">
          <p>Indicaste que no tienes carnet. Una persona revisará tu caso y te orientará sobre los requisitos.</p>
        </Alert>
      )}

      {v.alert && (
        <Alert tone={v.alert.tone} title={v.alert.title}>
          <p>{v.alert.text}</p>
        </Alert>
      )}

      <StatusTimeline items={v.timeline} />

      {simulada && (
        <Alert tone="demo" title="Modo demostración">
          <p>Esta solicitud no se envió a un servidor: no hay backend conectado todavía. El estado mostrado es ilustrativo.</p>
        </Alert>
      )}

      <div className="status-actions">
        {estado === 'requiere_correcciones' && v.correccion && (
          <Button arrow onClick={() => navigate(STEPS.find((s) => s.key === v.correccion!.paso)!.path)}>
            Corregir ahora
          </Button>
        )}
        {estado === 'no_aprobada' && (
          <Button arrow onClick={() => navigate('/ayuda')}>
            Solicitar orientación
          </Button>
        )}
        {estado === 'aprobada' && (
          <Button arrow onClick={() => navigate('/iniciar-sesion')}>
            Iniciar sesión
          </Button>
        )}
        {estado !== 'requiere_correcciones' && (
        <Button
          variant="ghost"
          onClick={() => {
            reiniciar();
            navigate(BASE);
          }}
        >
          Terminar y volver al inicio
        </Button>
        )}
      </div>
    </section>
  );
}
