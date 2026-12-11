import { describe, expect, it } from 'vitest';
import { parseCodigoVendedor } from './qr';

describe('parseCodigoVendedor', () => {
  it('acepta el esquema propio, una URL /v/ y el código solo', () => {
    expect(parseCodigoVendedor('mareapp:vendedor:MAV-0001')).toBe('MAV-0001');
    expect(parseCodigoVendedor('https://mareapp.co/v/mav-0002')).toBe('MAV-0002');
    expect(parseCodigoVendedor('  mav-0003 ')).toBe('MAV-0003');
  });
  it('rechaza QR ajenos o malformados (nunca se abren enlaces)', () => {
    expect(parseCodigoVendedor('https://ejemplo.com/promo')).toBeNull();
    expect(parseCodigoVendedor('javascript:alert(1)')).toBeNull();
    expect(parseCodigoVendedor('MAV-1')).toBeNull();
    expect(parseCodigoVendedor('')).toBeNull();
  });
});
