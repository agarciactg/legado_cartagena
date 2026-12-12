/**
 * Mapa ILUSTRATIVO de la costa de Cartagena para consumidores (respaldo sin Google Maps).
 * Los marcadores usan posiciones relativas (porcentaje). Al integrar un mapa real
 * (p. ej. con lat/lng y GPS autorizado) este componente se sustituye manteniendo
 * la misma interfaz: `marcadores`, `seleccionado` y `onSelect`.
 */
import { useEffect, useRef } from 'react';
import { Icon } from './Icon';
import type { EstadoVerificacion } from '@/features/consumidor/types';

export interface MarcadorMapa {
  id: string;
  etiqueta: string;
  estado: EstadoVerificacion;
  x: number;
  y: number;
}

interface MaleconMapProps {
  marcadores: MarcadorMapa[];
  seleccionado: string | null;
  onSelect: (id: string) => void;
}

const ZONAS = [
  { label: 'Bocagrande', x: 13, y: 70 },
  { label: 'Centro', x: 31, y: 32 },
  { label: 'Getsemaní', x: 46, y: 72 },
  { label: 'Malecón del Mar', x: 67, y: 30 },
  { label: 'La Boquilla', x: 87, y: 26 },
];

export function MaleconMap({ marcadores, seleccionado, onSelect }: MaleconMapProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // En móvil el mapa se desliza: centra el marcador seleccionado.
  useEffect(() => {
    const cont = scrollRef.current;
    const m = marcadores.find((x) => x.id === seleccionado);
    if (!cont || !m || cont.scrollWidth <= cont.clientWidth) return;
    const objetivo = (m.x / 100) * cont.scrollWidth - cont.clientWidth / 2;
    cont.scrollTo({ left: Math.max(0, objetivo), behavior: 'smooth' });
  }, [seleccionado, marcadores]);

  return (
    <div className="cmap-scroll" ref={scrollRef}>
    <div className="cmap" role="group" aria-label="Mapa ilustrativo de Cartagena con vendedores">
      <svg viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="cmap-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8FD3D6" />
            <stop offset="1" stopColor="#C4ECE6" />
          </linearGradient>
        </defs>
        <rect width="1000" height="620" fill="#F3E7C8" />
        {/* Mar Caribe */}
        <path d="M0 0h1000v250c-90 20-160 60-260 70s-180-30-280-10-170 70-270 60S70 300 0 310z" fill="url(#cmap-sea)" />
        <g fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="3" strokeLinecap="round" className="cmap-waves">
          <path d="M60 70q30-12 60 0t60 0" /><path d="M380 50q30-12 60 0t60 0" /><path d="M720 90q30-12 60 0t60 0" />
          <path d="M180 170q30-12 60 0t60 0" /><path d="M560 150q30-12 60 0t60 0" /><path d="M860 190q30-12 60 0t60 0" />
        </g>
        {/* Playa */}
        <path d="M0 310c100 10 170-40 270-60s180 30 280 10 170-50 260-70 120-20 190-30v46c-70 10-110 20-190 34s-160 64-260 74-180-26-280-6-170 66-270 54z" fill="#F7DC9C" />
        {/* Paseo del Malecón */}
        <path id="paseo" d="M0 366c100 12 170-40 270-58s180 30 280 10 170-50 260-70 120-20 190-32" fill="none" stroke="var(--deep)" strokeWidth="22" strokeLinecap="round" />
        <path d="M0 366c100 12 170-40 270-58s180 30 280 10 170-50 260-70 120-20 190-32" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="14 12" />
        {/* Avenida y ciudad (sin edificios, solo manzanas) */}
        <path d="M0 430c110 6 180-40 280-54s170 26 270 6 170-46 260-64 120-18 190-28" fill="none" stroke="#E2D2A8" strokeWidth="30" />
        <g fill="#E9DCB8">
          <rect x="40" y="480" width="150" height="90" rx="14" /><rect x="230" y="460" width="170" height="110" rx="14" />
          <rect x="440" y="450" width="140" height="120" rx="14" /><rect x="620" y="430" width="160" height="140" rx="14" />
          <rect x="820" y="410" width="140" height="160" rx="14" />
        </g>
        {/* Palmeras estilizadas */}
        <g fill="#3E8E6A" opacity=".8">
          {[[120, 300], [330, 278], [520, 300], [700, 262], [900, 226]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="9" />
          ))}
        </g>
        <text x="960" y="40" textAnchor="end" fontSize="22" fontWeight="700" fill="#2F6F66">Mar Caribe</text>
      </svg>

      {ZONAS.map((z) => (
        <span key={z.label} className="cmap-zone" style={{ left: `${z.x}%`, top: `${z.y}%` }} aria-hidden="true">
          {z.label} <small>ejemplo</small>
        </span>
      ))}

      {marcadores.map((m) => {
        const activo = m.id === seleccionado;
        return (
          <button
            key={m.id}
            type="button"
            className={`cpin cpin--${m.estado === 'verificado' ? 'ok' : 'wait'}`}
            style={{ left: `${m.x}%`, top: `${m.y}%` }}
            aria-pressed={activo}
            aria-label={`${m.etiqueta}, ${m.estado === 'verificado' ? 'verificado' : 'verificación pendiente'}`}
            onClick={() => onSelect(m.id)}
          >
            <span className="cpin-head">
              <Icon name={m.estado === 'verificado' ? 'badgeCheck' : 'clock'} strokeWidth={2.4} />
            </span>
            <span className="cpin-name" aria-hidden="true">{m.etiqueta}</span>
          </button>
        );
      })}

      <span className="cmap-compass" aria-hidden="true">N</span>
    </div>
    </div>
  );
}
