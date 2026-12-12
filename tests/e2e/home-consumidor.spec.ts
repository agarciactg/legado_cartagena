import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const fixture = (f: string) => path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', f);

async function revisarAccesibilidad(page: Page, contexto: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serias = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serias.map((v) => `${contexto}: ${v.id} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test('Home: los dos caminos funcionan', async ({ page }) => {
  await page.goto('/');
  await revisarAccesibilidad(page, 'home');
  await page.locator('a.path--buyer').click();
  await expect(page.getByRole('heading', { name: 'Explora el Malecón' })).toBeVisible();
  await page.goto('/');
  await page.locator('a.path--seller').click();
  await expect(page.getByRole('heading', { name: 'Haz visible tu negocio' })).toBeVisible();
  await revisarAccesibilidad(page, 'vendedores');
  await page.getByRole('link', { name: /Registrarme/ }).click();
  await expect(page.getByRole('heading', { name: 'Crea tu registro de vendedor' })).toBeVisible();
});

test('Mapa: marcadores, ficha y perfil (sin vendedores ficticios verificados)', async ({ page }) => {
  await page.goto('/explorar/mapa');
  // Funciona con Google Maps (si hay clave) o con el mapa ilustrativo de respaldo.
  const marcador = page.getByRole('button', { name: /^Cocadas del Caribe.*verificación pendiente$/ });
  await marcador.first().click({ timeout: 20_000 });
  await expect(page.locator('.vcard').getByText('Verificación pendiente')).toBeVisible();
  await expect(page.locator('.vcard').getByText('Ejemplo ficticio')).toBeVisible();
  if (await page.locator('.gmap').count()) {
    // Tarjeta sobre el mapa de Google: nombre, categoría y verificación.
    const tarjeta = page.locator('.giw');
    await expect(tarjeta.getByText('Alimentos y bebidas')).toBeVisible();
    await expect(tarjeta.getByText('Verificación pendiente')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Usar mi ubicación' })).toBeVisible();
  } else {
    await revisarAccesibilidad(page, 'mapa');
  }
  // Ningún vendedor de demostración se presenta como verificado.
  await page.getByRole('button', { name: 'Verificados' }).click();
  await expect(page.getByText('No hay vendedores publicados para este filtro.')).toBeVisible();
  await expect(page.getByRole('button', { name: /, verificado$/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Todos' }).click();
  await page.locator('.vlist-item', { hasText: 'Frutas La Morena' }).click();
  await page.locator('.vcard').getByRole('link', { name: 'Ver negocio' }).click();
  await expect(page.getByRole('heading', { name: 'Frutas La Morena' })).toBeVisible();
  await expect(page.getByText('Ejemplo ficticio')).toBeVisible();
  await revisarAccesibilidad(page, 'perfil');
});

test('Mapa: "Usar mi ubicación" pide permiso y centra el mapa', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 10.4368, longitude: -75.5356 });
  await page.goto('/explorar/mapa');
  await page.locator('.gmap .gpin, .cmap-scroll').first().waitFor({ timeout: 20_000 });
  test.skip(!(await page.locator('.gmap').count()), 'Sin clave de Google Maps: se usa el mapa ilustrativo');
  await page.getByRole('button', { name: 'Usar mi ubicación' }).click();
  await expect(page.locator('.gme')).toBeVisible({ timeout: 15_000 });
});

test('Escáner: QR real por foto, QR ajeno y código manual', async ({ page }) => {
  await page.goto('/explorar/escanear');
  await revisarAccesibilidad(page, 'escáner');
  await page.locator('input[type=file]').setInputFiles(fixture('qr-ajeno.png'));
  await expect(page.getByText(/Este código no es de/)).toBeVisible();
  await page.locator('input[type=file]').setInputFiles(fixture('qr-vendedor.png'));
  await expect(page.getByRole('heading', { name: 'Fotos al Atardecer' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Código leído correctamente')).toBeVisible();

  await page.goto('/explorar/escanear');
  await page.getByLabel('Código del vendedor').fill('MAV-9999');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByText('No encontramos a este vendedor')).toBeVisible();
});
