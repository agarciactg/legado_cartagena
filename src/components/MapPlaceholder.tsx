/**
 * Mapa ILUSTRATIVO (SVG estático). No usa geolocalización ni una librería de mapas.
 * Preparado para sustituirse por un mapa real: recibe sectores con coordenadas
 * relativas y emite el sector elegido.
 */
import { Icon } from './Icon';

interface MapSector {
  value: string;
  label: string;
  mapa?: { x: number; y: number };
}

interface MapPlaceholderProps {
  sectores: MapSector[];
  value: string;
  onSelect: (value: string) => void;
}

export function MapPlaceholder({ sectores, value, onSelect }: MapPlaceholderProps) {
  return (
    <div className="map" role="group" aria-label="Mapa ilustrativo de sectores de ejemplo">
      <svg viewBox="0 0 600 236" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="600" height="236" fill="#F4EBD3" />
        {/* Mar Caribe */}
        <path d="M0 0h600v86c-60 14-110 4-160 18s-100 34-170 26S110 96 0 118z" fill="#BFE6E0" />
        <path d="M0 18c80-10 120 10 200 2s140-16 220-4 120 8 180 0" stroke="#fff" strokeOpacity=".7" strokeWidth="2" fill="none" />
        <path d="M0 52c70-8 130 8 200 0s150-14 230-2 110 6 170-2" stroke="#fff" strokeOpacity=".5" strokeWidth="2" fill="none" />
        {/* Playa y Malecón */}
        <path d="M0 118c110-22 190 16 270 12s120-20 170-26 110-4 160-18v20c-50 14-110 12-160 18s-90 26-170 28S110 136 0 140z" fill="#F7DFA3" />
        <path d="M0 140c110-4 190 14 270 12s120-20 170-26 110-4 160-14" stroke="var(--deep)" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M0 140c110-4 190 14 270 12s120-20 170-26 110-4 160-14" stroke="#fff" strokeWidth="2" strokeDasharray="10 9" fill="none" />
        {/* Ciudad */}
        <g fill="#E3D6B4">
          <rect x="30" y="170" width="70" height="40" rx="6" /><rect x="120" y="176" width="90" height="44" rx="6" />
          <rect x="240" y="180" width="60" height="38" rx="6" /><rect x="330" y="170" width="100" height="48" rx="6" />
          <rect x="460" y="160" width="80" height="50" rx="6" />
        </g>
        <text x="560" y="34" textAnchor="end" fontSize="13" fontWeight="700" fill="#2F6F66" fontFamily="inherit">Mar Caribe</text>
      </svg>

      {sectores
        .filter((s) => s.mapa)
        .map((s) => (
          <button
            key={s.value}
            type="button"
            className="pin"
            style={{ left: `${s.mapa!.x}%`, top: `${s.mapa!.y}%` }}
            aria-pressed={value === s.value}
            onClick={() => onSelect(s.value)}
          >
            <span className="pin-label">{s.label.replace(' (ejemplo)', '')}</span>
            <span className="pin-dot" aria-hidden="true" />
            <span className="sr-only">{value === s.value ? ' (seleccionado)' : ''}</span>
          </button>
        ))}

      <p className="map-caption">
        <Icon name="info" />
        Mapa ilustrativo con sectores de ejemplo. No usa tu ubicación.
      </p>
    </div>
  );
}
