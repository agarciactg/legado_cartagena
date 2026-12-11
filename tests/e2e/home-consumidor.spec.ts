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

test('Mapa: marcadores, ficha y perfil', async ({ page }) => {
  await page.goto('/explorar/mapa');
  const pendiente = page.getByRole('button', { name: 'Cocadas del Caribe, verificación pendiente' });
  await pendiente.click();
  await expect(pendiente).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.vcard').getByText('Verificación pendiente')).toBeVisible();
  await revisarAccesibilidad(page, 'mapa');
  await page.getByRole('button', { name: 'Verificados' }).click();
  await expect(page.getByRole('button', { name: /verificación pendiente/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Frutas La Morena, verificado' }).click();
  await page.getByRole('link', { name: 'Ver negocio' }).click();
  await expect(page.getByRole('heading', { name: 'Frutas La Morena' })).toBeVisible();
  await expect(page.getByText('Ejemplo ficticio')).toBeVisible();
  await revisarAccesibilidad(page, 'perfil');
});

test('Escáner: QR real por foto, QR ajeno y código manual', async ({ page }) => {
  await page.goto('/explorar/escanear');
  await revisarAccesibilidad(page, 'escáner');
  await page.locator('input[type=file]').setInputFiles(fixture('qr-ajeno.png'));
  await expect(page.getByText(/Este código no es de/)).toBeVisible();
  await page.locator('input[type=file]').setInputFiles(fixture('qr-verificado.png'));
  await expect(page.getByRole('heading', { name: 'Fotos al Atardecer' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Código leído correctamente')).toBeVisible();

  await page.goto('/explorar/escanear');
  await page.getByLabel('Código del vendedor').fill('MAV-9999');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByText('No encontramos a este vendedor')).toBeVisible();
});
