import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '@/app/App';
import { RegistroProvider } from './store';
import { SessionProvider } from '@/features/auth/session';
import { validarArchivo } from './useDocumentUpload';

const renderApp = (path: string) =>
  render(
    <SessionProvider>
    <RegistroProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </RegistroProvider>
    </SessionProvider>,
  );

beforeEach(() => sessionStorage.clear());

describe('Registro: paso 1', () => {
  it('deshabilita Continuar y explica cuántos datos faltan', () => {
    renderApp('/registro/personal');
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
    expect(screen.getByText('Faltan completar o corregir 8 datos')).toBeInTheDocument();
  });

  it('muestra el error junto al campo al salir de él', async () => {
    const user = userEvent.setup();
    renderApp('/registro/personal');
    const correo = screen.getByLabelText(/Correo electrónico/);
    await user.type(correo, 'maria@');
    await user.tab();
    expect(await screen.findByText(/Revisa el correo/)).toBeInTheDocument();
    expect(correo).toHaveAttribute('aria-invalid', 'true');
    expect(correo).toHaveAttribute('aria-describedby', 'correo-error');
  });

  it('el botón de contraseña alterna visibilidad con aria-pressed', async () => {
    const user = userEvent.setup();
    renderApp('/registro/personal');
    const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.getElementById('password')).toHaveAttribute('type', 'text');
  });

  it('completa el paso, avanza y conserva los datos al volver', async () => {
    const user = userEvent.setup();
    renderApp('/registro/personal');
    await user.type(screen.getByLabelText(/Nombre completo/), 'María Fernanda Pérez Ruiz');
    await user.selectOptions(screen.getByLabelText(/Tipo de documento/), 'CC');
    await user.type(screen.getByLabelText(/Número de documento/), '1234567890');
    await user.type(screen.getByLabelText(/Fecha de nacimiento/), '1990-05-14');
    await user.type(screen.getByLabelText(/Número de celular/), '3001234567');
    await user.type(screen.getByLabelText(/Correo electrónico/), 'maria.perez@ejemplo.com');
    await user.type(document.getElementById('password')!, 'Malecon2026');
    await user.type(document.getElementById('confirmarPassword')!, 'Malecon2026');

    const continuar = screen.getByRole('button', { name: 'Continuar' });
    await waitFor(() => expect(continuar).toBeEnabled());
    await user.click(continuar);
    expect(await screen.findByRole('heading', { name: 'Información comercial' }, { timeout: 3000 })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Volver' }));
    expect(await screen.findByLabelText(/Nombre completo/)).toHaveValue('María Fernanda Pérez Ruiz');
    expect(screen.getByLabelText(/Correo electrónico/)).toHaveValue('maria.perez@ejemplo.com');
  });

  it('no guarda la contraseña en sessionStorage', async () => {
    const user = userEvent.setup();
    renderApp('/registro/personal');
    await user.type(document.getElementById('password')!, 'Malecon2026');
    await user.type(screen.getByLabelText(/Nombre completo/), 'María Pérez');
    expect(sessionStorage.getItem('mareapp:registro:v1') ?? '').not.toContain('Malecon2026');
  });
});

describe('Guarda de navegación', () => {
  it('redirige al primer paso incompleto', async () => {
    renderApp('/registro/carnet');
    expect(await screen.findByRole('heading', { name: 'Información personal' })).toBeInTheDocument();
  });
});

describe('Pantalla de estado', () => {
  it('sin solicitud enviada vuelve al inicio', async () => {
    renderApp('/registro/estado');
    expect(await screen.findByRole('heading', { name: 'Crea tu registro de vendedor' })).toBeInTheDocument();
  });
});

describe('validarArchivo', () => {
  it('rechaza formatos que no son JPG/PNG', () => {
    expect(validarArchivo(new File(['x'], 'doc.pdf', { type: 'application/pdf' }))).toMatch(/no es una imagen/);
  });
  it('rechaza archivos vacíos y demasiado grandes', () => {
    expect(validarArchivo(new File([], 'a.png', { type: 'image/png' }))).toMatch(/vacío/);
    const grande = new File([new Uint8Array(9 * 1024 * 1024)], 'b.jpg', { type: 'image/jpeg' });
    expect(validarArchivo(grande)).toMatch(/máximo/);
  });
  it('acepta un PNG válido', () => {
    expect(validarArchivo(new File(['x'], 'c.png', { type: 'image/png' }))).toBeNull();
  });
});
