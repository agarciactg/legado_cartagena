/**
 * Mapa real del Malecón del Mar con Google Maps (API oficial Maps JavaScript).
 * - Centrado en el Malecón (Av. Santander, Cartagena); zoom y desplazamiento nativos.
 * - Marcadores MareApp (AdvancedMarker): sello verde = verificado por la Cámara de
 *   Comercio; reloj amarillo = pendiente; borde punteado + "DEMO" = ejemplo ficticio.
 * - Al tocar un marcador: tarjeta con nombre, negocio, categoría y verificación.
 * - "Usar mi ubicación": solo al pulsar y con permiso del navegador; no se guarda.
 * Si la clave falla (dominio no autorizado, API sin habilitar…) se avisa al padre
 * para mostrar el mapa ilustrativo.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  APIProvider,
  AdvancedMarker,
  APILoadingStatus,
  ControlPosition,
  InfoWindow,
  Map,
  MapControl,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { appConfig } from '@/config/appConfig';
import { Icon } from '@/components/Icon';
import { DemoTag, VerificationBadge } from '@/components/VerificationBadge';
import { categorias, labelDe } from '@/features/registro/catalogs';
import { dentroDeCartagena, MENSAJE_GEO, obtenerPosicionActual, type ErrorGeolocalizacion } from '@/services';
import type { VendedorPublico } from './types';

interface Props {
  vendedores: VendedorPublico[];
  seleccionadoId: string | null;
  onSelect: (id: string | null) => void;
  onFallo: () => void;
}

function PinVendedor({ v, activo }: { v: VendedorPublico; activo: boolean }) {
  const ok = v.verificacion.estado === 'verificado';
  return (
    <span className={`gpin ${ok ? 'gpin--ok' : 'gpin--wait'} ${v.demo ? 'gpin--demo' : ''} ${activo ? 'is-active' : ''}`}>
      <span className="gpin-head">
        <Icon name={ok ? 'badgeCheck' : 'clock'} />
      </span>
      {v.demo && <span className="gpin-demo">DEMO</span>}
    </span>
  );
}

/** Lleva la vista al vendedor elegido (también desde la lista). */
function EnfocarSeleccion({ destino }: { destino: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (map && destino) map.panTo(destino);
  }, [map, destino?.lat, destino?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function MiUbicacion() {
  const map = useMap();
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [estado, setEstado] = useState<'idle' | 'buscando'>('idle');
  const [mensaje, setMensaje] = useState<string | null>(null);

  const usar = async () => {
    setEstado('buscando');
    setMensaje(null);
    try {
      const p = await obtenerPosicionActual();
      const punto = { lat: p.lat, lng: p.lng };
      setPos(punto);
      if (dentroDeCartagena(punto)) {
        map?.panTo(punto);
        map?.setZoom(17);
      } else {
        setMensaje('Estás lejos del Malecón: mantenemos el mapa en Cartagena.');
      }
    } catch (e) {
      setMensaje(MENSAJE_GEO[e as ErrorGeolocalizacion] ?? MENSAJE_GEO['no-disponible']);
    } finally {
      setEstado('idle');
    }
  };

  return (
    <>
      <MapControl position={ControlPosition.TOP_LEFT}>
        <div className="gmap-ctrl">
          <button type="button" className="gmap-btn" onClick={usar} disabled={estado === 'buscando'} aria-busy={estado === 'buscando' || undefined}>
            {estado === 'buscando' ? <span className="spinner spinner--dark" aria-hidden="true" /> : <Icon name="mapPin" />}
            {estado === 'buscando' ? 'Buscando…' : 'Usar mi ubicación'}
          </button>
          {mensaje && <p className="gmap-msg" role="status">{mensaje}</p>}
        </div>
      </MapControl>
      {pos && (
        <AdvancedMarker position={pos} title="Tu ubicación" zIndex={1000} anchorLeft="-50%" anchorTop="-50%">
          <span className="gme" aria-label="Tu ubicación" />
        </AdvancedMarker>
      )}
    </>
  );
}

function Contenido({ vendedores, seleccionadoId, onSelect, onFallo }: Props) {
  const status = useApiLoadingStatus();
  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) onFallo();
  }, [status, onFallo]);

  const { centro, zoom, zoomMin, limites, mapId } = appConfig.mapa;
  const sel = vendedores.find((v) => v.id === seleccionadoId) ?? null;
  const destino = sel?.ubicacion?.coordenadas ?? null;

  return (
    <Map
      className="gmap"
      mapId={mapId}
      defaultCenter={centro}
      defaultZoom={zoom}
      minZoom={zoomMin}
      gestureHandling="cooperative"
      disableDefaultUI
      zoomControl
      fullscreenControl
      clickableIcons={false}
      restriction={{ latLngBounds: limites, strictBounds: false }}
      onClick={() => onSelect(null)}
      aria-label="Mapa de Google del Malecón del Mar con los vendedores"
    >
      {vendedores.map((v) => (
        <AdvancedMarker
          key={v.id}
          position={v.ubicacion!.coordenadas!}
          title={`${v.nombreComercial}${v.demo ? ' (ejemplo ficticio)' : ''}, ${v.verificacion.estado === 'verificado' ? 'verificado' : 'verificación pendiente'}`}
          zIndex={v.id === seleccionadoId ? 999 : undefined}
          onClick={() => onSelect(v.id)}
        >
          <PinVendedor v={v} activo={v.id === seleccionadoId} />
        </AdvancedMarker>
      ))}

      {sel && destino && (
        <InfoWindow
          position={destino}
          pixelOffset={[0, -50]}
          onCloseClick={() => onSelect(null)}
          headerContent={<strong className="giw-title">{sel.nombreComercial}</strong>}
          shouldFocus={false}
        >
          <div className="giw">
            <p className="giw-cat">{labelDe(categorias, sel.categoria)}</p>
            <div className="giw-badges">
              <VerificationBadge estado={sel.verificacion.estado} />
              {sel.demo && <DemoTag />}
            </div>
            <Link className="link" to={`/explorar/vendedor/${sel.id}`}>Ver negocio</Link>
          </div>
        </InfoWindow>
      )}

      <EnfocarSeleccion destino={destino} />
      <MiUbicacion />
    </Map>
  );
}

export function MapaGoogle(props: Props) {
  return (
    <APIProvider apiKey={appConfig.mapa.apiKey} language="es" region="CO" onError={props.onFallo}>
      <Contenido {...props} />
    </APIProvider>
  );
}

export default MapaGoogle;
