/**
 * Mapa interactivo del Malecón con los vendedores publicados.
 * - Con VITE_GOOGLE_MAPS_API_KEY: Google Maps real centrado en el Malecón del Mar.
 * - Sin clave (o si la clave falla): mapa ilustrativo, identificado como tal.
 * Ubicaciones: DECLARADAS por cada vendedor (en la capa demo, puntos ficticios).
 * La publicación de posiciones GPS de vendedores aprobados queda preparada.
 */
import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { appConfig } from '@/config/appConfig';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert } from '@/components/Feedback';
import { Button } from '@/components/Button';
import { ChoiceGroup } from '@/components/Choice';
import { Icon } from '@/components/Icon';
import { MaleconMap } from '@/components/MaleconMap';
import { DemoTag, VerificationBadge } from '@/components/VerificationBadge';
import { categorias, labelDe, sectores, tiposPuesto } from '@/features/registro/catalogs';
import { useVendedores } from './useVendedores';

const MapaGoogle = lazy(() => import('./MapaGoogle'));

const FILTROS = [
  { value: 'todos', label: 'Todos' },
  { value: 'verificado', label: 'Verificados' },
  { value: 'pendiente', label: 'En trámite' },
];

export function MapaMalecon() {
  const { vendedores, cargando, error, reintentar } = useVendedores();
  const [params, setParams] = useSearchParams();
  const filtro = params.get('filtro') ?? 'todos';
  const seleccionadoId = params.get('vendedor');

  const actualizar = (cambios: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    Object.entries(cambios).forEach(([k, v]) => (v === null ? p.delete(k) : p.set(k, v)));
    setParams(p, { replace: true });
  };

  const [falloGoogle, setFalloGoogle] = useState(false);
  const usarGoogle = Boolean(appConfig.mapa.apiKey) && !falloGoogle;
  const onFallo = useCallback(() => setFalloGoogle(true), []);
  const hayDemo = (vendedores ?? []).some((v) => v.demo);

  const visibles = useMemo(
    () =>
      (vendedores ?? []).filter(
        (v) => v.ubicacion && (!usarGoogle || v.ubicacion.coordenadas) && (filtro === 'todos' || v.verificacion.estado === filtro),
      ),
    [vendedores, filtro, usarGoogle],
  );
  const seleccionado = visibles.find((v) => v.id === seleccionadoId) ?? null;
  const cuenta = (e: string) => (vendedores ?? []).filter((v) => v.ubicacion && v.verificacion.estado === e).length;

  return (
    <div className="c-page pane-anim">
      <header className="c-head">
        <p className="eyebrow">Mapa</p>
        <h1 className="h1">Vendedores en el Malecón</h1>
        <p className="lead">Toca un marcador para ver el negocio. Los verificados por la Cámara de Comercio llevan sello verde; los que están en trámite, reloj amarillo.</p>
      </header>

      <div className="map-toolbar">
        <ChoiceGroup name="filtro" label="Mostrar" options={FILTROS} value={filtro} onChange={(v) => actualizar({ filtro: v === 'todos' ? null : v, vendedor: null })} />
        <ul className="map-legend" aria-label="Leyenda">
          <li><span className="legend-dot legend-dot--ok" /> Verificado ({cuenta('verificado')})</li>
          <li><span className="legend-dot legend-dot--wait" /> En trámite ({cuenta('pendiente')})</li>
          {hayDemo && <li><span className="legend-dot legend-dot--demo" /> DEMO: ejemplo ficticio</li>}
        </ul>
      </div>

      {error && (
        <Alert tone="err" title="No pudimos cargar el mapa" role="alert">
          <p>Revisa tu conexión.</p>
          <Button size="sm" variant="ghost" icon="refresh" onClick={reintentar}>Reintentar</Button>
        </Alert>
      )}

      {falloGoogle && (
        <Alert tone="info" title="Mostramos el mapa ilustrativo">
          <p>No pudimos cargar Google Maps en este momento. Los vendedores y sus fichas siguen disponibles.</p>
        </Alert>
      )}

      <div className="map-layout">
        <div className="map-stage">
          {cargando ? (
            <div className="cmap cmap--loading"><p className="loading-line"><span className="spinner spinner--dark" aria-hidden="true" /> Cargando vendedores…</p></div>
          ) : usarGoogle ? (
            <Suspense fallback={<div className="gmap gmap--loading"><p className="loading-line"><span className="spinner spinner--dark" aria-hidden="true" /> Cargando mapa…</p></div>}>
              <MapaGoogle vendedores={visibles} seleccionadoId={seleccionado?.id ?? null} onSelect={(id) => actualizar({ vendedor: id })} onFallo={onFallo} />
            </Suspense>
          ) : (
            <MaleconMap
              marcadores={visibles.map((v) => ({ id: v.id, etiqueta: v.nombreComercial, estado: v.verificacion.estado, x: v.ubicacion!.mapa.x, y: v.ubicacion!.mapa.y }))}
              seleccionado={seleccionado?.id ?? null}
              onSelect={(id) => actualizar({ vendedor: id })}
            />
          )}
          {usarGoogle ? (
            <p className="map-caption-out">
              <Icon name="info" width={16} height={16} />
              {hayDemo ? 'Los marcadores DEMO son ejemplos ficticios en puntos aproximados del Malecón (Av. Santander). ' : ''}
              Ubicaciones declaradas por cada vendedor; aún no se actualizan por GPS. Tu ubicación solo se usa si pulsas «Usar mi ubicación» y no se guarda.
            </p>
          ) : (
            <>
              <p className="map-swipe-hint"><Icon name="arrowRight" width={14} height={14} /> Desliza para recorrer todo el Malecón</p>
              <p className="map-caption-out">
                <Icon name="info" width={16} height={16} />
                Mapa ilustrativo. Ubicaciones aproximadas que declara cada vendedor; aún no se actualizan por GPS. No usamos tu ubicación.
              </p>
            </>
          )}
        </div>

        <aside className="map-panel" aria-live="polite">
          {seleccionado ? (
            <article className="vcard" aria-labelledby="vcard-title">
              <div className="vcard-top">
                <span className="vcard-ico"><Icon name={categorias.find((c) => c.value === seleccionado.categoria)?.icon ?? 'store'} /></span>
                <button type="button" className="icon-btn" aria-label="Cerrar ficha" onClick={() => actualizar({ vendedor: null })}>
                  <Icon name="x" />
                </button>
              </div>
              <h2 id="vcard-title" className="vcard-title">{seleccionado.nombreComercial}</h2>
              <div className="vcard-badges">
                <VerificationBadge estado={seleccionado.verificacion.estado} />
                {seleccionado.demo && <DemoTag />}
              </div>
              <p className="vcard-desc">{seleccionado.descripcion}</p>
              <dl className="vcard-dl">
                <div><dt>Categoría</dt><dd>{labelDe(categorias, seleccionado.categoria)}</dd></div>
                <div><dt>Puesto</dt><dd>{labelDe(tiposPuesto, seleccionado.tipoPuesto)}</dd></div>
                <div><dt>Zona</dt><dd>{labelDe(sectores, seleccionado.ubicacion!.sector)}</dd></div>
              </dl>
              <Link className="btn btn--primary btn--block" to={`/explorar/vendedor/${seleccionado.id}`}>
                Ver negocio <Icon name="arrowRight" className="arrow" />
              </Link>
            </article>
          ) : (
            <div className="map-empty">
              <Icon name="mapPin" />
              <p>{visibles.length ? 'Selecciona un marcador o un vendedor de la lista.' : cargando ? '' : 'No hay vendedores publicados para este filtro.'}</p>
            </div>
          )}
        </aside>
      </div>

      {!cargando && visibles.length > 0 && (
        <section aria-labelledby="lista-vendedores">
          <h2 id="lista-vendedores" className="c-h2">Vendedores en esta vista ({visibles.length})</h2>
          <ul className="vlist">
            {visibles.map((v) => (
              <li key={v.id}>
                <button type="button" className="vlist-item" aria-pressed={v.id === seleccionado?.id} onClick={() => { actualizar({ vendedor: v.id }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                  <span className={`legend-dot legend-dot--${v.verificacion.estado === 'verificado' ? 'ok' : 'wait'}`} aria-hidden="true" />
                  <span className="vlist-name">{v.nombreComercial}</span>
                  <span className="vlist-meta">{labelDe(categorias, v.categoria)} · {labelDe(sectores, v.ubicacion!.sector).replace(' (ejemplo)', '')}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
