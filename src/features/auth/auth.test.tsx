import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '@/app/App';
import { SessionProvider } from './session';
import { RegistroProvider } from '@/features/registro/store';
import { destinoPorSesion, destinoSeguro, type Sesion } from '@/services';
import { MockVendorDirectory } from '@/services/vendorDirectory';
import { personalConCuentaSchema, personalSchema } from '@/features/registro/schema';

const renderAt = (path: string) =>
  render(
    <SessionProvider>
      <RegistroProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </RegistroProvider>
    </SessionProvider>,
  );

const sesion = (p: Partial<Sesion>): Sesion => ({
  usuarioId: 'u1', rol: 'consumidor', nombre: 'Ana', nombreProveedor: null, correo: 'ana@correo.com',
  correoVerificado: false, proveedores: ['password'], simulada: false, ...p,
});

describe('destinos tras iniciar sesión', () => {
  it('solo acepta rutas internas (sin redirecciones abiertas)', () => {
    expect(destinoSeguro('/explorar')).toBe('/explorar');
    expect(destinoSeguro('//malicioso.com')).toBeNull();
    expect(destinoSeguro('https://malicioso.com')).toBeNull();
    expect(destinoSeguro('/\\malicioso.com')).toBeNull();
  });
  it('lleva a cada tipo de usuario a su área', () => {
    expect(destinoPorSesion(sesion({ rol: null }))).toBe('/completar-perfil');
    expect(destinoPorSesion(sesion({ rol: 'vendedor' }))).toBe('/vendedor/panel');
    expect(destinoPorSesion(sesion({ rol: 'consumidor' }))).toBe('/explorar');
    expect(destinoPorSesion(sesion({ rol: 'consumidor' }), '/explorar/mapa')).toBe('/explorar/mapa');
    // Sin perfil no se salta el paso de completar perfil aunque pida volver.
    expect(destinoPorSesion(sesion({ rol: null }), '/explorar')).toBe('/completar-perfil');
  });
});

describe('páginas de acceso sin proyecto configurado (pruebas)', () => {
  it('el inicio de sesión muestra todos los métodos y avisa con honestidad que no está conectado', async () => {
    renderAt('/iniciar-sesion');
    expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeInTheDocument();
    expect(screen.getByText('Inicio de sesión sin conectar')).toBeInTheDocument();
    for (const p of ['Google', 'Microsoft', 'Facebook']) {
      expect(screen.getByRole('button', { name: `Continuar con ${p}` })).toBeDisabled();
    }
    expect(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' })).toHaveAttribute('href', '/recuperar-contrasena');
    expect(screen.getByRole('link', { name: 'Crear una cuenta' })).toHaveAttribute('href', '/crear-cuenta');
  });

  it('"Mi cuenta" exige sesión', async () => {
    renderAt('/cuenta');
    expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeInTheDocument();
  });

  it('crear cuenta pregunta primero el tipo de usuario', async () => {
    renderAt('/crear-cuenta');
    expect(await screen.findByRole('group', { name: 'Tipo de cuenta' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Registrarme con Google/ })).not.toBeInTheDocument();
  });
});

describe('registro con cuenta existente', () => {
  const base = { nombreCompleto: 'María Pérez', tipoDocumento: 'CC', numeroDocumento: '1234567', fechaNacimiento: '1990-01-01', celular: '3001234567', correo: 'maria@correo.com' };
  it('no exige contraseña si ya hay cuenta, pero sí sin cuenta', () => {
    expect(personalConCuentaSchema.safeParse(base).success).toBe(true);
    expect(personalSchema.safeParse({ ...base, password: '', confirmarPassword: '' }).success).toBe(false);
  });
});

describe('directorio de demostración', () => {
  it('ningún vendedor ficticio aparece como verificado y todos están marcados como demo', async () => {
    const lista = await new MockVendorDirectory().listar();
    expect(lista.length).toBeGreaterThan(0);
    expect(lista.every((v) => v.demo && v.verificacion.estado !== 'verificado')).toBe(true);
    expect(lista.every((v) => v.ubicacion?.coordenadas)).toBe(true);
  });
});
