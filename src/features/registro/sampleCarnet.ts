/**
 * SOLO DESARROLLO: genera una imagen de carnet FICTICIO para probar el flujo
 * sin usar documentos reales. No imita ningún carnet ni entidad oficial.
 */
import { PREFIJO_SIMULACION_BORROSA } from '@/services/mockDocumentService';

export async function crearCarnetDeEjemplo(opts: { borrosa?: boolean; lado?: 'frontal' | 'posterior' } = {}): Promise<File> {
  const w = opts.borrosa ? 360 : 1200;
  const h = Math.round(w / 1.586);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d')!;
  const s = w / 1200;

  x.fillStyle = '#FFFFFF';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#244B43';
  x.fillRect(0, 0, w, 160 * s);
  x.fillStyle = '#FFFFFF';
  x.font = `800 ${44 * s}px sans-serif`;
  x.fillText('CARNET DE VENDEDOR', 60 * s, 98 * s);
  x.fillStyle = '#FFD500';
  x.fillRect(w - 330 * s, 52 * s, 270 * s, 60 * s);
  x.fillStyle = '#242424';
  x.font = `800 ${30 * s}px sans-serif`;
  x.fillText('DOCUMENTO DE PRUEBA', w - 318 * s, 94 * s);

  if (opts.lado !== 'posterior') {
    x.fillStyle = '#E8E2D4';
    x.fillRect(60 * s, 210 * s, 250 * s, 320 * s);
    x.fillStyle = '#242424';
    x.font = `700 ${26 * s}px sans-serif`;
    const filas: [string, string][] = [
      ['NOMBRE', 'María Fernanda Pérez Ruiz'],
      ['N.º DE CARNET', 'MDM-04521'],
      ['VIGENCIA', '31/12/2027'],
    ];
    filas.forEach(([k, v], i) => {
      x.fillStyle = '#6E6A60';
      x.font = `700 ${22 * s}px sans-serif`;
      x.fillText(k, 360 * s, (240 + i * 110) * s);
      x.fillStyle = '#242424';
      x.font = `800 ${38 * s}px sans-serif`;
      x.fillText(v, 360 * s, (285 + i * 110) * s);
    });
  } else {
    x.fillStyle = '#242424';
    for (let i = 0; i < 70; i++) x.fillRect((80 + i * 14) * s, 260 * s, (i % 3 ? 5 : 10) * s, 180 * s);
  }

  x.save();
  x.translate(w * 0.7, h * 0.78);
  x.rotate(-0.2);
  x.fillStyle = 'rgba(215,25,32,0.16)';
  x.font = `800 ${90 * s}px sans-serif`;
  x.fillText('EJEMPLO', -200 * s, 0);
  x.restore();
  const grad = x.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#D71920');
  grad.addColorStop(0.33, '#D71920');
  grad.addColorStop(0.33, '#FFD500');
  grad.addColorStop(0.66, '#FFD500');
  grad.addColorStop(0.66, '#008C55');
  grad.addColorStop(1, '#008C55');
  x.fillStyle = grad;
  x.fillRect(0, h - 22 * s, w, 22 * s);

  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
  const nombre = opts.borrosa ? `${PREFIJO_SIMULACION_BORROSA}.png` : `carnet-ejemplo-${opts.lado ?? 'frontal'}.png`;
  return new File([blob], nombre, { type: 'image/png' });
}
