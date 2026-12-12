/**
 * Autenticación real contra Firebase Emulator Suite (proyecto demo-mareapp).
 * Los proveedores (Google, Microsoft, Facebook) se completan en la ventana
 * emergente que ofrece el emulador: es el mismo flujo de signInWithPopup que en producción.
 */
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PASSWORD = 'Malecon2026';
const correoUnico = (base: string) => `${base}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@ejemplo.com`;

async function revisarAccesibilidad(page: Page, contexto: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serias = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serias.map((v) => `${contexto}: ${v.id} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

/** Completa la ventana del proveedor simulado por el emulador. */
async function accederConProveedor(page: Page, boton: string, cuenta: { email: string; nombre?: string }) {
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: boton }).click()]);
  await popup.waitForLoadState('networkidle');
  // La lista de cuentas del emulador se dibuja en dos tiempos: reintenta hasta ver el formulario.
  await expect(async () => {
    if (!(await popup.locator('#email-input').isVisible())) await popup.getByText('Add new account').click({ timeout: 2_000 });
    await expect(popup.locator('#email-input')).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await popup.locator('#email-input').fill(cuenta.email);
  if (cuenta.nombre) await popup.locator('#display-name-input').fill(cuenta.nombre);
  await Promise.all([popup.waitForEvent('close'), popup.getByRole('button', { name: /^Sign in with/ }).click()]);
}

async function crearConsumidorConCorreo(page: Page, nombre: string, correo: string) {
  await page.goto('/crear-cuenta?tipo=consumidor');
  await page.locator('#nombre').fill(nombre);
  await page.locator('#correo').fill(correo);
  await page.locator('#password').fill(PASSWORD);
  await page.locator('#confirmarPassword').fill(PASSWORD);
  await page.locator('#aceptaDatos').check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { name: 'Explora el Malecón' })).toBeVisible();
}

async function cerrarSesion(page: Page) {
  await page.goto('/cuenta');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL('/');
}

test('consumidor: crea cuenta con correo, cierra sesión y vuelve a entrar; sin duplicados', async ({ page }) => {
  const correo = correoUnico('ana');
  await page.goto('/crear-cuenta');
  await revisarAccesibilidad(page, 'crear cuenta');
  await page.getByRole('button', { name: /Quiero comprar/ }).click();
  await expect(page.getByRole('button', { name: 'Registrarme con Google' })).toBeEnabled();
  await crearConsumidorConCorreo(page, 'Ana Torres', correo);
  await expect(page.getByText(/Tu cuenta está lista/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Mi cuenta (Ana Torres)' })).toBeVisible();

  await page.goto('/cuenta');
  await expect(page.getByRole('heading', { name: 'Mi cuenta' })).toBeVisible();
  await expect(page.locator('.acct-method', { hasText: 'Correo y contraseña' }).getByText('Vinculado')).toBeVisible();
  await revisarAccesibilidad(page, 'mi cuenta');
  await cerrarSesion(page);

  // Inicio de sesión tradicional: error claro y luego acceso.
  await page.goto('/iniciar-sesion');
  await revisarAccesibilidad(page, 'login');
  await page.locator('#correo').fill(correo);
  await page.locator('#password').fill('Incorrecta2026');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByText('El correo o la contraseña no son correctos.')).toBeVisible();
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Explora el Malecón' })).toBeVisible();
  await cerrarSesion(page);

  // El mismo correo no puede crear una segunda cuenta.
  await page.goto('/crear-cuenta?tipo=consumidor');
  await page.locator('#nombre').fill('Ana Otra');
  await page.locator('#correo').fill(correo);
  await page.locator('#password').fill(PASSWORD);
  await page.locator('#confirmarPassword').fill(PASSWORD);
  await page.locator('#aceptaDatos').check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('Ya existe una cuenta con este correo', { exact: false })).toBeVisible();
});

test('recuperar contraseña no revela si el correo existe', async ({ page }) => {
  await page.goto('/iniciar-sesion');
  await page.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).click();
  await page.locator('#correo').fill(correoUnico('nadie'));
  await page.getByRole('button', { name: 'Enviar enlace' }).click();
  await expect(page.getByText('Revisa tu correo')).toBeVisible();
  await revisarAccesibilidad(page, 'recuperar');
});

test('consumidor con Google: solo pide lo que falta y puede agregar contraseña', async ({ page }) => {
  const correo = correoUnico('laura');
  await page.goto('/crear-cuenta?tipo=consumidor');
  await accederConProveedor(page, 'Registrarme con Google', { email: correo, nombre: 'Laura Gómez' });

  await expect(page.getByRole('heading', { name: 'Completa tu perfil' })).toBeVisible();
  await expect(page.getByText('Laura Gómez', { exact: true })).toBeVisible(); // nombre del proveedor: no se pide
  await expect(page.locator('#nombre')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Quiero comprar/ })).toHaveAttribute('aria-pressed', 'true');
  await revisarAccesibilidad(page, 'completar perfil');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('Debes aceptar los términos y el tratamiento de datos')).toBeVisible();
  await page.locator('#acepta').check();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Explora el Malecón' })).toBeVisible();

  await page.goto('/cuenta');
  await expect(page.locator('.acct-method', { hasText: 'Google' }).getByText('Vinculado')).toBeVisible();
  // Un único método: no se puede quitar.
  await expect(page.locator('.acct-method', { hasText: 'Google' }).getByRole('button', { name: 'Quitar' })).toBeDisabled();
  await page.getByRole('button', { name: 'Agregar contraseña' }).click();
  await page.locator('#nueva').fill(PASSWORD);
  await page.locator('#confirmarNueva').fill(PASSWORD);
  await page.getByRole('button', { name: 'Guardar contraseña' }).click();
  await expect(page.getByText('Contraseña agregada', { exact: false })).toBeVisible();
  await expect(page.locator('.acct-method', { hasText: 'Correo y contraseña' }).getByText('Vinculado')).toBeVisible();
  await expect(page.locator('.acct-method', { hasText: 'Google' }).getByRole('button', { name: 'Quitar' })).toBeEnabled();
});

test('mismo correo con Google: entra a la MISMA cuenta, sin duplicarla', async ({ page }) => {
  // Nota: la ventana del emulador marca el correo del proveedor como verificado. Firebase
  // une entonces el acceso a la cuenta existente (si el correo de esa cuenta no estaba
  // verificado, Firebase retira la contraseña anterior para evitar suplantaciones).
  // El caso "account-exists-with-different-credential" se cubre en las pruebas unitarias.
  const correo = correoUnico('carlos');
  await crearConsumidorConCorreo(page, 'Carlos Ruiz', correo);
  await cerrarSesion(page);

  await page.goto('/iniciar-sesion');
  await accederConProveedor(page, 'Continuar con Google', { email: correo, nombre: 'Carlos R.' });
  // Sin pasar por "completar perfil": es la misma cuenta y conserva su perfil de consumidor.
  await expect(page.getByRole('heading', { name: 'Explora el Malecón' })).toBeVisible();
  await page.goto('/cuenta');
  await expect(page.getByText('Cuenta de consumidor')).toBeVisible();
  await expect(page.getByText('Hola, Carlos Ruiz.', { exact: false })).toBeVisible();
  await expect(page.locator('.acct-method', { hasText: 'Google' }).getByText('Vinculado')).toBeVisible();
});

test('vendedor con Microsoft: el acceso no sustituye el registro comercial; GPS preparado', async ({ page, context }) => {
  const correo = correoUnico('rosa');
  await page.goto('/crear-cuenta?tipo=vendedor');
  await expect(page.getByText(/después completarás los 5 pasos/)).toBeVisible();
  await accederConProveedor(page, 'Registrarme con Microsoft', { email: correo, nombre: 'Rosa Julio' });

  await expect(page.getByRole('heading', { name: 'Completa tu perfil' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Vendo en el Malecón/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Continuar al registro' }).click();

  // Paso 1 con lo que entregó el proveedor y sin contraseña.
  await expect(page.getByRole('heading', { name: 'Información personal' })).toBeVisible();
  await expect(page.locator('#nombreCompleto')).toHaveValue('Rosa Julio');
  await expect(page.locator('#correo')).toHaveValue(correo);
  await expect(page.locator('#correo')).toHaveAttribute('readonly', '');
  await expect(page.locator('#password')).toHaveCount(0);

  // Sin completar el registro, el panel lo exige.
  await page.goto('/vendedor/panel');
  await expect(page.getByText('Tu registro comercial está pendiente')).toBeVisible();
  await expect(page.getByText('Registro incompleto')).toBeVisible();

  // Ubicación GPS: solo al pulsar, se guarda (reglas de Firestore: rol vendedor y dentro de Cartagena).
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 10.4368, longitude: -75.5356, accuracy: 12 });
  await page.getByRole('button', { name: 'Compartir mi ubicación actual' }).click();
  await expect(page.getByText('Guardamos tu ubicación.')).toBeVisible();
  await expect(page.getByText(/precisión ±12 m/)).toBeVisible();
  await revisarAccesibilidad(page, 'panel vendedor');
});

test('vendedor con correo: el paso 1 crea el acceso y un correo repetido no crea otra cuenta', async ({ page, browser }) => {
  const correo = correoUnico('pedro');
  const llenarPaso1 = async (p: Page) => {
    await p.goto('/registro/personal');
    await p.locator('#nombreCompleto').fill('Pedro Castillo Mena');
    await p.locator('#tipoDocumento').selectOption('CC');
    await p.locator('#numeroDocumento').fill('1234567890');
    await p.locator('#fechaNacimiento').fill('1985-03-02');
    await p.locator('#celular').fill('3001234567');
    await p.locator('#correo').fill(correo);
    await p.locator('#password').fill(PASSWORD);
    await p.locator('#confirmarPassword').fill(PASSWORD);
    await p.getByRole('button', { name: 'Continuar' }).click();
  };
  await llenarPaso1(page);
  await expect(page.getByRole('heading', { name: 'Información comercial' })).toBeVisible();
  await expect(page.getByText('Hola, Pedro')).toBeVisible();
  // Volver al paso 1: ya no pide contraseña.
  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.locator('#password')).toHaveCount(0);

  // Otra persona (otro navegador) con el mismo correo: se le pide iniciar sesión.
  const otro = await browser.newPage();
  await llenarPaso1(otro);
  await expect(otro.getByText('Ya existe una cuenta con este correo', { exact: false })).toBeVisible();
  await expect(otro.getByRole('link', { name: 'Inicia sesión' }).last()).toHaveAttribute('href', /volver=\/registro\/personal/);
  await otro.close();
});
