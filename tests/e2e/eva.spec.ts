import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function revisarAccesibilidad(page: Page, contexto: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serias = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serias.map((v) => `${contexto}: ${v.id} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test('Home: una sola pantalla, sin scroll, con la palenquera y los dos caminos', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('img', { name: /palenquera/ })).toBeVisible();
  await expect(page.locator('a.path--seller')).toBeInViewport();
  await expect(page.locator('a.path--buyer')).toBeInViewport();
  await expect(page.getByRole('button', { name: /Pregúntale a Eva/ })).toBeInViewport();
  const { alto, vista } = await page.evaluate(() => ({ alto: document.documentElement.scrollHeight, vista: innerHeight }));
  expect(alto).toBeLessThanOrEqual(vista);
});

test('Eva: pregunta y respuesta en streaming (servidor simulado SOLO en esta prueba)', async ({ page }) => {
  let cuerpo: unknown = null;
  // Intercepta la función de Eva: la prueba no llama a ninguna IA real ni gasta créditos.
  await page.route('**/us-central1/eva', async (route) => {
    cuerpo = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/x-ndjson',
      body: '{"tipo":"texto","texto":"Prueba la arepa de huevo "}\n{"tipo":"texto","texto":"y el pescado frito con patacón."}\n{"tipo":"fin","cortado":false}\n',
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: /Pregúntale a Eva/ }).click();
  const dialogo = page.getByRole('dialog', { name: 'Eva' });
  await expect(dialogo).toBeVisible();
  await revisarAccesibilidad(page, 'chat de Eva');

  await dialogo.getByRole('button', { name: '¿Qué comida típica debo probar?' }).click();
  await expect(dialogo.getByText('Prueba la arepa de huevo y el pescado frito con patacón.')).toBeVisible();
  expect(cuerpo).toEqual({ mensajes: [{ rol: 'usuario', texto: '¿Qué comida típica debo probar?' }] });

  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
});

test('Eva: errores del servidor se muestran con honestidad y se puede reintentar', async ({ page }) => {
  let llamadas = 0;
  await page.route('**/us-central1/eva', async (route) => {
    llamadas++;
    if (llamadas === 1) {
      await route.fulfill({ status: 503, contentType: 'application/json', body: '{"codigo":"ocupada"}' });
    } else {
      await route.fulfill({ status: 200, contentType: 'application/x-ndjson', body: '{"tipo":"texto","texto":"Ya estoy aquí."}\n{"tipo":"fin","cortado":false}\n' });
    }
  });

  await page.goto('/explorar');
  await page.getByRole('button', { name: /Pregúntale a Eva/ }).click();
  await page.getByLabel('Escribe tu pregunta para Eva').fill('¿Dónde queda Getsemaní?');
  await page.getByRole('button', { name: 'Enviar pregunta' }).click();
  await expect(page.getByRole('alert')).toContainText('Eva está muy ocupada');
  await page.getByRole('button', { name: /Reintentar/ }).click();
  await expect(page.getByText('Ya estoy aquí.')).toBeVisible();
});
