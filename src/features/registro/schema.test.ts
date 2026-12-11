import { describe, expect, it } from 'vitest';
import { comercialSchema, contarFaltantes, faltantesCarnet, normalizarCelular, personalSchema, ubicacionSchema } from './schema';
import { documentoVacio } from './store';

const personalOk = {
  nombreCompleto: 'María Fernanda Pérez Ruiz',
  tipoDocumento: 'CC',
  numeroDocumento: '1234567890',
  fechaNacimiento: '1990-05-14',
  celular: '300 123 4567',
  correo: 'maria.perez@ejemplo.com',
  password: 'Malecon2026',
  confirmarPassword: 'Malecon2026',
};

const errores = (r: ReturnType<typeof personalSchema.safeParse>) =>
  r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message]));

describe('personalSchema', () => {
  it('acepta datos válidos', () => {
    expect(personalSchema.safeParse(personalOk).success).toBe(true);
  });

  it('exige nombre y apellido', () => {
    expect(errores(personalSchema.safeParse({ ...personalOk, nombreCompleto: 'María' })).nombreCompleto).toMatch(/apellido/);
  });

  it('valida el celular colombiano (10 dígitos, empieza por 3)', () => {
    expect(personalSchema.safeParse({ ...personalOk, celular: '3001234567' }).success).toBe(true);
    expect(personalSchema.safeParse({ ...personalOk, celular: '+57 300 123 4567' }).success).toBe(true);
    expect(errores(personalSchema.safeParse({ ...personalOk, celular: '2001234567' })).celular).toBeDefined();
    expect(errores(personalSchema.safeParse({ ...personalOk, celular: '30012345' })).celular).toBeDefined();
  });

  it('valida el formato del correo', () => {
    expect(errores(personalSchema.safeParse({ ...personalOk, correo: 'maria@' })).correo).toBeDefined();
  });

  it('valida el documento: 5–15 alfanuméricos sin puntos', () => {
    expect(errores(personalSchema.safeParse({ ...personalOk, numeroDocumento: '1.234.567' })).numeroDocumento).toBeDefined();
    expect(errores(personalSchema.safeParse({ ...personalOk, numeroDocumento: '1234' })).numeroDocumento).toBeDefined();
    expect(personalSchema.safeParse({ ...personalOk, tipoDocumento: 'PAS', numeroDocumento: 'AB12345' }).success).toBe(true);
  });

  it('rechaza fechas futuras', () => {
    const manana = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    expect(errores(personalSchema.safeParse({ ...personalOk, fechaNacimiento: manana })).fechaNacimiento).toBeDefined();
  });

  it('exige requisitos de contraseña', () => {
    for (const password of ['corta1A', 'sinmayuscula1', 'SinNumeroAqui']) {
      expect(errores(personalSchema.safeParse({ ...personalOk, password, confirmarPassword: password })).password).toBeDefined();
    }
  });

  it('detecta contraseñas distintas aunque haya otros errores', () => {
    const e = errores(personalSchema.safeParse({ ...personalOk, correo: '', confirmarPassword: 'Otra2026' }));
    expect(e.confirmarPassword).toBe('Las contraseñas no coinciden');
    expect(e.correo).toBeDefined();
  });

  it('cuenta los campos faltantes', () => {
    expect(contarFaltantes(personalSchema, { ...personalOk, correo: '', celular: '' })).toBe(2);
    expect(contarFaltantes(personalSchema, personalOk)).toBe(0);
  });
});

describe('comercialSchema y ubicacionSchema', () => {
  it('limita la descripción a 240 caracteres', () => {
    const base = { nombreNegocio: 'Frutas', tiempoVendiendo: '1-3', tipoVendedor: 'fijo', categoria: 'alimentos' };
    expect(comercialSchema.safeParse({ ...base, descripcion: 'Frutas y jugos naturales' }).success).toBe(true);
    expect(comercialSchema.safeParse({ ...base, descripcion: 'x'.repeat(241) }).success).toBe(false);
  });

  it('rechaza opciones fuera del catálogo', () => {
    expect(
      ubicacionSchema.safeParse({ sector: 'inventado', ubicacionPuesto: 'Frente al mar', puntoReferencia: '', tipoPuesto: 'carrito' }).success,
    ).toBe(false);
  });

  it('el punto de referencia es opcional y "No estoy seguro" es válido', () => {
    expect(
      ubicacionSchema.safeParse({ sector: 'no-seguro', ubicacionPuesto: 'Frente al mar', puntoReferencia: '', tipoPuesto: 'kiosco' }).success,
    ).toBe(true);
  });
});

describe('faltantesCarnet', () => {
  const docs = { frontal: documentoVacio, posterior: documentoVacio, sinCarnet: false, situacion: '' };
  it('exige la foto frontal lista', () => {
    expect(faltantesCarnet(docs)).toBe(1);
    expect(faltantesCarnet({ ...docs, frontal: { fase: 'listo', progreso: 100 } })).toBe(0);
  });
  it('"No tengo carnet" permite continuar (revisión manual)', () => {
    expect(faltantesCarnet({ ...docs, sinCarnet: true })).toBe(0);
  });
  it('bloquea mientras la foto posterior se procesa o tiene error', () => {
    expect(faltantesCarnet({ ...docs, frontal: { fase: 'listo', progreso: 100 }, posterior: { fase: 'procesando', progreso: 100 } })).toBe(1);
  });
});

describe('normalizarCelular', () => {
  it('quita espacios y el prefijo +57', () => {
    expect(normalizarCelular('+57 300 123 4567')).toBe('3001234567');
  });
});
