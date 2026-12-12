import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import { SessionProvider } from '@/features/auth/session';
import { RegistroProvider } from '@/features/registro/store';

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

describe('Rutas y accesos', () => {
  it('la Home presenta los dos caminos', () => {
    renderAt('/');
    const caminos = within(screen.getByRole('group', { name: 'Elige cómo quieres entrar' }));
    expect(caminos.getByRole('link', { name: /Soy vendedor/ })).toHaveAttribute('href', '/vendedores');
    expect(caminos.getByRole('link', { name: /Soy consumidor/ })).toHaveAttribute('href', '/explorar');
  });

  it('el consumidor entra sin sesión', () => {
    renderAt('/explorar');
    expect(screen.getByRole('heading', { name: 'Explora el Malecón' })).toBeInTheDocument();
  });

  it('sin sesión, "Soy vendedor" ofrece registrarse o iniciar sesión', async () => {
    renderAt('/vendedores');
    expect(await screen.findByRole('link', { name: /Registrarme/ })).toHaveAttribute('href', '/registro');
    expect(screen.getByRole('link', { name: /Ya tengo cuenta/ })).toHaveAttribute('href', '/iniciar-sesion?tipo=vendedor');
  });

  it('el panel de vendedor exige sesión de vendedor', async () => {
    renderAt('/vendedor/panel');
    expect(await screen.findByRole('heading', { name: 'Haz visible tu negocio' })).toBeInTheDocument();
  });
});
