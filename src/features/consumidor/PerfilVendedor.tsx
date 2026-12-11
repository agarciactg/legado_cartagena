/** Ficha pública de un vendedor (llegada desde QR, mapa o enlace). */
import { Link, useLocation, useParams } from 'react-router-dom';
import { Alert } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { DemoTag, VerificationBadge } from '@/components/VerificationBadge';
import { appConfig } from '@/config/appConfig';
import { categorias, labelDe, sectores, tiposPuesto } from '@/features/registro/catalogs';
import { useVendedor } from './useVendedores';

const fecha = (iso?: string) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

export function PerfilVendedor() {
  const { id } = useParams();
  const desdeQr = (useLocation().state as { origen?: string } | null)?.origen === 'qr';
  const { cargando, vendedor: v } = useVendedor(id);

  if (cargando) return <p className="loading-line c-page"><span className="spinner spinner--dark" aria-hidden="true" /> Cargando vendedor…</p>;

  if (!v)
    return (
      <div className="c-page pane-anim">
        <h1 className="h1">No encontramos este vendedor</h1>
        <p className="lead">Puede que el enlace sea incorrecto o que el vendedor ya no esté publicado.</p>
        <div className="status-actions">
          <Link to="/explorar/escanear" className="btn btn--dark"><Icon name="scan" /> Escanear otro código</Link>
          <Link to="/explorar/mapa" className="btn btn--ghost"><Icon name="map" /> Ver el mapa</Link>
        </div>
      </div>
    );

  const ok = v.verificacion.estado === 'verificado';
  const cat = categorias.find((c) => c.value === v.categoria);

  return (
    <article className="c-page profile pane-anim" aria-labelledby="perfil-nombre">
      {desdeQr && (
        <p className="qr-ok" role="status"><Icon name="check" strokeWidth={3} /> Código leído correctamente</p>
      )}

      <header className={`profile-hero ${ok ? 'is-ok' : 'is-wait'}`}>
        <span className="profile-ico"><Icon name={cat?.icon ?? 'store'} /></span>
        <div className="profile-id">
          <p className="profile-code">Código {v.codigo}</p>
          <h1 id="perfil-nombre" className="h1">{v.nombreComercial}</h1>
          <div className="vcard-badges">
            <VerificationBadge estado={v.verificacion.estado} size="lg" />
            {v.demo && <DemoTag />}
          </div>
        </div>
      </header>

      <p className="profile-desc">{v.descripcion}</p>

      <dl className="profile-facts">
        <div><dt>Categoría</dt><dd>{labelDe(categorias, v.categoria)}</dd></div>
        <div><dt>Tipo de puesto</dt><dd>{labelDe(tiposPuesto, v.tipoPuesto)}</dd></div>
        <div><dt>Zona</dt><dd>{v.ubicacion ? labelDe(sectores, v.ubicacion.sector) : 'No informada'}</dd></div>
      </dl>

      {ok ? (
        <Alert tone="ok" title="Negocio verificado">
          <p>
            Verificado por la {v.verificacion.entidad ?? appConfig.verificacion.entidad}
            {v.verificacion.fecha ? ` el ${fecha(v.verificacion.fecha)}` : ''}.
          </p>
        </Alert>
      ) : (
        <Alert tone="warn" title="Verificación en trámite">
          <p>Este vendedor está registrado, pero su verificación por la {appConfig.verificacion.entidad} todavía no se ha confirmado.</p>
        </Alert>
      )}

      <section aria-labelledby="productos">
        <h2 id="productos" className="c-h2">Productos y servicios</h2>
        {v.productos.length ? (
          <ul className="products">
            {v.productos.map((p) => (
              <li key={p.nombre}>
                <b>{p.nombre}</b>
                {p.descripcion && <span>{p.descripcion}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-note">Este vendedor aún no ha publicado sus productos.</p>
        )}
      </section>

      <div className="status-actions">
        {v.ubicacion && (
          <Link to={`/explorar/mapa?vendedor=${v.id}`} className="btn btn--primary"><Icon name="map" /> Ver en el mapa</Link>
        )}
        <Link to="/explorar/escanear" className="btn btn--ghost"><Icon name="scan" /> Escanear otro código</Link>
      </div>
    </article>
  );
}
