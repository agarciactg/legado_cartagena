/**
 * Ilustración ORIGINAL de una palenquera (vendedora de frutas tradicional de Cartagena),
 * en estilo plano y respetuoso, con la paleta de la marca. Se anima solo con CSS
 * (balanceo, falda, carga y parpadeo) y se detiene con prefers-reduced-motion.
 *
 * - <Palenquera />: figura completa, para el fondo de la Home.
 * - <EscenaCartagena />: mar, sol, isla, palmeras y aves (sin edificios).
 * - <EvaAvatar />: retrato pequeño para el chat de Eva.
 */

const PIEL = '#6B4226';
const PIEL_SOMBRA = '#563420';
const ROJO = '#D71920';
const AMARILLO = '#FFD500';
const VERDE = '#008C55';
const VERDE_OSCURO = '#0B6B45';

export function Palenquera({ className = '' }: { className?: string }) {
  return (
    <svg className={`pq ${className}`} viewBox="0 0 360 760" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="pq-falda-clip">
          <path d="M148 420C120 520 70 620 46 712Q80 728 115 716Q150 730 180 716Q212 730 246 716Q282 728 314 712C290 620 240 520 212 420Z" />
        </clipPath>
        <linearGradient id="pq-ponchera" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#E3E9EB" />
          <stop offset="1" stopColor="#9DABB0" />
        </linearGradient>
      </defs>

      <ellipse cx="180" cy="738" rx="124" ry="12" fill="#244B43" opacity=".18" />

      <g className="pq-cuerpo">
        {/* Pies con sandalias */}
        <ellipse cx="150" cy="722" rx="22" ry="9" fill={PIEL} />
        <ellipse cx="212" cy="724" rx="22" ry="9" fill={PIEL} />
        <path d="M134 718h32M196 720h32" stroke={ROJO} strokeWidth="5" strokeLinecap="round" />

        {/* Pollera de vuelos */}
        <g className="pq-falda">
          <g clipPath="url(#pq-falda-clip)">
            <rect x="30" y="410" width="300" height="330" fill={ROJO} />
            <path d="M30 548Q75 536 120 548T210 548T300 548T390 548V596Q345 584 300 596T210 596T120 596T30 596Z" fill={AMARILLO} />
            <path d="M30 642Q75 630 120 642T210 642T300 642T390 642V676Q345 664 300 676T210 676T120 676T30 676Z" fill={VERDE} />
            <path d="M30 600Q75 588 120 600T210 600T300 600" stroke="#fff" strokeWidth="4" fill="none" />
            <path d="M168 440Q158 580 136 716M194 440Q204 580 226 716M182 470V716M152 450Q120 580 86 712M208 450Q240 580 276 712" stroke="#8E0F14" strokeWidth="2.5" fill="none" opacity=".35" />
          </g>
          <path d="M46 712Q80 728 115 716Q150 730 180 716Q212 730 246 716Q282 728 314 712" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>

        {/* Blusa y faja */}
        <path d="M150 318C145 360 145 395 150 424H210C215 395 215 360 210 318Z" fill={AMARILLO} />
        <rect x="144" y="410" width="72" height="16" rx="7" fill={VERDE} />
        <circle cx="200" cy="418" r="5" fill={AMARILLO} />

        {/* Brazo en la cintura */}
        <path d="M232 318Q264 348 264 384Q262 410 228 418" stroke={PIEL} strokeWidth="20" fill="none" strokeLinecap="round" />
        <ellipse cx="224" cy="418" rx="11" ry="10" fill={PIEL_SOMBRA} />

        {/* Hombros y vuelos de la blusa */}
        <path d="M162 276H198L203 300Q232 302 250 316H110Q128 302 157 300Z" fill={PIEL} />
        <path d="M104 328Q180 306 256 328L262 352Q246 368 228 354Q212 370 196 356Q180 370 164 356Q148 370 132 354Q114 368 98 352Z" fill={ROJO} />
        <path d="M108 314Q180 294 252 314L256 336Q240 350 224 338Q208 352 192 340Q176 352 160 340Q144 352 128 338Q114 350 104 336Z" fill="#fff" />
        <path d="M110 326Q180 308 250 326" stroke={AMARILLO} strokeWidth="3" fill="none" opacity=".9" />
      </g>

      {/* Cabeza, ponchera y brazo que la sostiene: se mecen juntos */}
      <g className="pq-carga">
        <rect x="168" y="258" width="24" height="30" rx="8" fill={PIEL_SOMBRA} />
        <circle cx="146" cy="240" r="7" fill={PIEL_SOMBRA} />
        <circle cx="214" cy="240" r="7" fill={PIEL_SOMBRA} />
        <circle cx="146" cy="257" r="7" fill="none" stroke={AMARILLO} strokeWidth="3" />
        <circle cx="214" cy="257" r="7" fill="none" stroke={AMARILLO} strokeWidth="3" />
        <ellipse cx="180" cy="236" rx="34" ry="38" fill={PIEL} />
        <path d="M160 226Q168 221 175 225M185 225Q192 221 200 226" stroke="#24140B" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <g className="pq-ojos">
          <ellipse cx="168" cy="236" rx="3.6" ry="4.6" fill="#1E120A" />
          <ellipse cx="192" cy="236" rx="3.6" ry="4.6" fill="#1E120A" />
        </g>
        <path d="M179 240Q176 248 182 249" stroke={PIEL_SOMBRA} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <circle cx="159" cy="251" r="6.5" fill="#C25B3C" opacity=".45" />
        <circle cx="201" cy="251" r="6.5" fill="#C25B3C" opacity=".45" />
        <path d="M167 255Q180 271 193 255Q180 261 167 255Z" fill="#3A1A10" />
        <path d="M171 257Q180 262 189 257" stroke="#fff" strokeWidth="2" fill="none" opacity=".85" />

        {/* Pañoleta y rodete */}
        <path d="M143 232Q138 194 180 186Q222 194 217 232Q202 213 180 213Q158 213 143 232Z" fill={ROJO} />
        <path d="M148 216Q180 198 212 216" stroke={AMARILLO} strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M146 226Q180 208 214 226" stroke={VERDE} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M210 200Q232 192 230 210Q222 204 214 210Z" fill={AMARILLO} />
        <ellipse cx="180" cy="186" rx="36" ry="8" fill="#FFF8E9" />

        {/* Ponchera con frutas */}
        <ellipse cx="180" cy="170" rx="112" ry="15" fill="#8796A0" />
        <g className="pq-frutas">
          <path d="M162 98L170 62L178 92L186 54L192 94L204 66L198 102Z" fill="#1FA866" />
          <path d="M168 100L156 72L176 96Z" fill={VERDE} />
          <ellipse cx="180" cy="132" rx="27" ry="35" fill="#E8A317" />
          <path d="M160 116L200 156M156 134L188 164M168 102L204 140M200 116L160 156M206 134L174 164M194 102L156 140" stroke="#B8770C" strokeWidth="2" />
          <ellipse cx="237" cy="140" rx="32" ry="20" fill="#9BC53D" transform="rotate(-14 237 140)" />
          <ellipse cx="237" cy="141" rx="26" ry="15" fill="#F28C28" transform="rotate(-14 237 141)" />
          <ellipse cx="236" cy="142" rx="11" ry="6" fill="#F6B26B" transform="rotate(-14 236 142)" />
          <circle cx="231" cy="143" r="2" fill="#2A160C" /><circle cx="237" cy="140" r="2" fill="#2A160C" /><circle cx="242" cy="141" r="2" fill="#2A160C" />
          <path d="M88 160Q96 116 142 108Q112 128 106 162Z" fill={AMARILLO} stroke="#C9A000" strokeWidth="2" />
          <path d="M98 164Q110 124 152 120Q124 138 118 166Z" fill="#FFE04D" stroke="#C9A000" strokeWidth="2" />
          <path d="M140 108l6-6" stroke="#5B4A12" strokeWidth="4" strokeLinecap="round" />
          <path d="M206 168Q243 118 282 164Z" fill="#E8384F" />
          <path d="M206 168Q243 118 282 164" stroke={VERDE} strokeWidth="7" fill="none" strokeLinecap="round" />
          <circle cx="232" cy="154" r="2" fill="#2A160C" /><circle cx="246" cy="148" r="2" fill="#2A160C" /><circle cx="258" cy="156" r="2" fill="#2A160C" />
          <ellipse cx="134" cy="156" rx="19" ry="14" fill="#F6A11B" />
          <path d="M122 150Q132 144 144 150" stroke={ROJO} strokeWidth="5" opacity=".5" fill="none" strokeLinecap="round" />
          <ellipse cx="160" cy="162" rx="16" ry="12" fill="#E4572E" />
          <circle cx="184" cy="163" r="11" fill="#FF9F1C" />
          <circle cx="204" cy="161" r="10" fill="#8BC34A" />
        </g>
        <path d="M68 170Q76 198 180 202Q284 198 292 170Q236 186 180 186Q124 186 68 170Z" fill="url(#pq-ponchera)" />
        <path d="M70 170Q124 184 180 184Q236 184 290 170" stroke="#F4F7F8" strokeWidth="4" fill="none" strokeLinecap="round" />

        {/* Brazo que sostiene la ponchera */}
        <path d="M124 320Q96 292 88 248Q84 206 104 178" stroke={PIEL} strokeWidth="22" fill="none" strokeLinecap="round" />
        <path d="M110 320Q104 306 118 300L132 318Z" fill="#fff" />
        <ellipse cx="104" cy="174" rx="13" ry="11" fill={PIEL_SOMBRA} />
      </g>
    </svg>
  );
}

const onda = (y: number, ancho = 2000) => {
  let d = `M0 ${y}`;
  for (let x = 0; x < ancho; x += 100) d += ' q25 -7 50 0 t50 0';
  return d;
};

export function EscenaCartagena({ className = '' }: { className?: string }) {
  return (
    <svg className={`escena ${className}`} viewBox="0 0 1000 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="esc-cielo" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FFF4D6" />
          <stop offset=".65" stopColor="#FFE08A" />
          <stop offset="1" stopColor="#FFC870" />
        </linearGradient>
        <linearGradient id="esc-mar" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2A9DA8" />
          <stop offset="1" stopColor="#117783" />
        </linearGradient>
        <linearGradient id="esc-arena" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#F6E2B4" />
          <stop offset="1" stopColor="#EBCB8B" />
        </linearGradient>
      </defs>

      <rect width="1000" height="480" fill="url(#esc-cielo)" />

      <g className="esc-sol">
        <g className="esc-rayos" stroke="#FFD500" strokeWidth="10" strokeLinecap="round" opacity=".55">
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="560" y1="200" x2="560" y2="160" transform={`rotate(${i * 30} 560 370)`} />
          ))}
        </g>
        <circle cx="560" cy="370" r="150" fill="#FFE27A" opacity=".55" />
        <circle cx="560" cy="370" r="118" fill="#FFD500" />
      </g>

      <g className="esc-nubes" fill="#fff" opacity=".85">
        <path d="M120 150a34 34 0 0 1 64-14a26 26 0 0 1 44 20h-108z" />
        <path d="M760 110a30 30 0 0 1 56-12a22 22 0 0 1 38 18h-94z" />
      </g>

      <g className="esc-aves" stroke="#244B43" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M300 210q12-12 24 0q12-12 24 0" />
        <path d="M352 182q9-9 18 0q9-9 18 0" />
        <path d="M700 230q10-10 20 0q10-10 20 0" />
      </g>

      {/* Isla en el horizonte (sin construcciones) */}
      <path d="M0 480Q60 452 140 462T280 470T380 480Z" fill="#3E8E6E" opacity=".55" />

      <rect y="478" width="1000" height="170" fill="url(#esc-mar)" />
      <rect y="478" width="1000" height="5" fill="#FFE9A8" opacity=".55" />
      <g className="esc-olas" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".45">
        <path d={onda(520)} />
        <path d={onda(566)} transform="translate(-40 0)" />
        <path d={onda(610)} />
      </g>

      <g className="esc-barco">
        <path d="M232 476h56l-8 12h-40z" fill="#244B43" />
        <path d="M262 470V422l22 46z" fill="#fff" />
        <path d="M258 470V430l-18 40z" fill={ROJO} />
      </g>

      <path d="M0 640Q140 618 300 632T620 628T1000 630V800H0Z" fill="url(#esc-arena)" />
      <path d="M0 640Q140 618 300 632T620 628T1000 630" stroke="#fff" strokeWidth="6" fill="none" opacity=".6" />

      {/* Palmeras */}
      <g>
        <path d="M150 800Q160 600 224 470" stroke="#8A5A33" strokeWidth="18" fill="none" strokeLinecap="round" />
        <g className="esc-palma">
          <path d="M224 470Q160 430 96 470Q150 446 224 472Z" fill={VERDE} />
          <path d="M224 470Q190 404 120 392Q186 420 222 474Z" fill={VERDE_OSCURO} />
          <path d="M224 470Q262 404 330 410Q268 426 226 474Z" fill={VERDE} />
          <path d="M224 470Q290 452 340 500Q282 470 226 474Z" fill={VERDE_OSCURO} />
          <path d="M224 470Q226 410 262 370Q238 420 228 474Z" fill="#1FA866" />
          <circle cx="220" cy="478" r="9" fill="#6B4A2A" /><circle cx="232" cy="482" r="8" fill="#6B4A2A" />
        </g>
      </g>
      <g>
        <path d="M860 800Q852 640 800 520" stroke="#8A5A33" strokeWidth="16" fill="none" strokeLinecap="round" />
        <g className="esc-palma esc-palma--2">
          <path d="M800 520Q860 484 920 516Q866 498 800 522Z" fill={VERDE} />
          <path d="M800 520Q830 462 896 452Q836 478 802 524Z" fill={VERDE_OSCURO} />
          <path d="M800 520Q766 462 704 466Q760 482 798 524Z" fill={VERDE} />
          <path d="M800 520Q740 506 700 550Q752 522 798 524Z" fill={VERDE_OSCURO} />
          <circle cx="804" cy="528" r="8" fill="#6B4A2A" />
        </g>
      </g>
    </svg>
  );
}

export function EvaAvatar({ className = '' }: { className?: string }) {
  return (
    <svg className={`eva-avatar ${className}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="32" fill={AMARILLO} />
      <path d="M10 64Q14 50 32 48Q50 50 54 64Z" fill="#fff" />
      <path d="M12 60Q32 52 52 60" stroke={ROJO} strokeWidth="4" fill="none" />
      <ellipse cx="32" cy="36" rx="12" ry="13.5" fill={PIEL} />
      <ellipse cx="27.5" cy="36" rx="1.4" ry="1.8" fill="#1E120A" />
      <ellipse cx="36.5" cy="36" rx="1.4" ry="1.8" fill="#1E120A" />
      <path d="M27.5 42Q32 46 36.5 42" stroke="#2A160C" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M19.5 34Q18 20 32 18Q46 20 44.5 34Q39 27 32 27Q25 27 19.5 34Z" fill={ROJO} />
      <path d="M21 28Q32 22 43 28" stroke={AMARILLO} strokeWidth="2" fill="none" />
      <path d="M12 16Q32 24 52 16Q46 22 32 22Q18 22 12 16Z" fill="#C9D3D6" />
      <circle cx="24" cy="13" r="5" fill="#F28C28" />
      <circle cx="33" cy="11" r="5.5" fill="#E4572E" />
      <circle cx="41" cy="14" r="4.5" fill="#8BC34A" />
    </svg>
  );
}
