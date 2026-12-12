import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Correo nuevo en cada corrida: el paso 1 crea la cuenta real (emulador de Firebase). */
const correoUnico = (base: string) => `${base}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@ejemplo.com`;

/** Falla si axe encuentra violaciones serias o críticas. */
async function revisarAccesibilidad(page: Page, contexto: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serias = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serias.map((v) => `${contexto}: ${v.id} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

test('flujo completo de registro', async ({ page }) => {
  await page.goto('/registro');
  await revisarAccesibilidad(page, 'inicio');
  await page.getByRole('button', { name: 'Comenzar registro' }).click();

  // Paso 1
  const continuar = page.getByRole('button', { name: 'Continuar' });
  await expect(continuar).toBeDisabled();
  await page.locator('#nombreCompleto').fill('María Fernanda Pérez Ruiz');
  await page.locator('#tipoDocumento').selectOption('CC');
  await page.locator('#numeroDocumento').fill('1234567890');
  await page.locator('#fechaNacimiento').fill('1990-05-14');
  await page.locator('#celular').fill('300 123 4567');
  await page.locator('#correo').fill(correoUnico('maria.perez'));
  await page.locator('#password').fill('Malecon2026');
  await page.locator('#confirmarPassword').fill('Malecon2026');
  await revisarAccesibilidad(page, 'paso 1');
  await continuar.click();

  // Paso 2
  await expect(page.getByRole('heading', { name: 'Información comercial' })).toBeVisible();
  await page.locator('#nombreNegocio').fill('Frutas La Morena');
  await page.locator('#tiempoVendiendo').selectOption('3-5');
  await page.getByRole('button', { name: 'Puesto fijo' }).click();
  await page.getByRole('button', { name: /Alimentos y bebidas/ }).click();
  await expect(page.getByRole('button', { name: /Alimentos y bebidas/ })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#descripcion').fill('Vendo frutas picadas y jugos naturales.');
  await revisarAccesibilidad(page, 'paso 2');
  await continuar.click();

  // Paso 3: el mapa y el selector están sincronizados
  await expect(page.getByRole('heading', { name: '¿Dónde trabajas?' })).toBeVisible();
  await page.getByRole('button', { name: /Centro histórico/ }).click();
  await expect(page.locator('#sector')).toHaveValue('centro-historico');
  await page.locator('#ubicacionPuesto').fill('Frente a la tercera banca');
  await page.getByRole('button', { name: 'Carrito' }).click();
  await expect(continuar).toBeEnabled();
  await page.waitForTimeout(300); // fin de la transición de color del botón
  await revisarAccesibilidad(page, 'paso 3');
  await continuar.click();

  // Paso 4: foto borrosa → error; imagen de ejemplo → pendiente de revisión
  await expect(page.getByRole('heading', { name: 'Carnet de vendedor', level: 2 })).toBeVisible();
  await expect(continuar).toBeDisabled();
  const frontal = page.locator('section.doc').first();
  await frontal.getByRole('button', { name: 'Simular foto borrosa' }).click();
  await expect(frontal.getByText('No pudimos leer la foto')).toBeVisible({ timeout: 15_000 });
  await expect(continuar).toBeDisabled();
  await frontal.getByRole('button', { name: 'Eliminar' }).click();
  await frontal.getByRole('button', { name: 'Usar imagen de ejemplo' }).click();
  await expect(frontal.getByText('Datos leídos del carnet')).toBeVisible({ timeout: 15_000 });
  await expect(frontal.getByText('Lectura simulada')).toBeVisible();
  await expect(page.getByText(/carnet verificado|carnet válido/i)).toHaveCount(0);
  await revisarAccesibilidad(page, 'paso 4');
  await continuar.click();

  // Paso 5
  await expect(page.getByRole('heading', { name: 'Revisa y envía' })).toBeVisible();
  await expect(page.getByText('Tu registro no se aprueba al enviarlo')).toBeVisible();
  const enviar = page.getByRole('button', { name: 'Enviar solicitud' });
  await expect(enviar).toBeDisabled();
  await page.locator('#aceptaTerminos').check();
  await page.locator('#aceptaDatos').check();
  await revisarAccesibilidad(page, 'paso 5');

  // Editar conserva los datos
  await page.getByRole('button', { name: 'Editar información comercial' }).click();
  await expect(page.locator('#nombreNegocio')).toHaveValue('Frutas La Morena');
  await continuar.click();
  await continuar.click();
  await continuar.click();
  await page.locator('#aceptaTerminos').check();
  await page.locator('#aceptaDatos').check();
  await enviar.click();

  // Estado
  await expect(page.getByRole('heading', { name: '¡Recibimos tu solicitud!' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Pendiente de revisión').first()).toBeVisible();
  await revisarAccesibilidad(page, 'estado');
});

test('"No tengo carnet" permite continuar hacia revisión manual', async ({ page }) => {
  await page.goto('/registro/personal');
  await page.locator('#nombreCompleto').fill('María Fernanda Pérez Ruiz');
  await page.locator('#tipoDocumento').selectOption('CC');
  await page.locator('#numeroDocumento').fill('1234567890');
  await page.locator('#fechaNacimiento').fill('1990-05-14');
  await page.locator('#celular').fill('3001234567');
  await page.locator('#correo').fill(correoUnico('maria.perez'));
  await page.locator('#password').fill('Malecon2026');
  await page.locator('#confirmarPassword').fill('Malecon2026');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.locator('#nombreNegocio').fill('Artesanías Doña Ana');
  await page.locator('#tiempoVendiendo').selectOption('mas-5');
  await page.getByRole('button', { name: 'Ambulante' }).click();
  await page.getByRole('button', { name: /Artesanías y recuerdos/ }).click();
  await page.locator('#descripcion').fill('Mochilas y sombreros vueltiaos.');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.locator('#sector').selectOption('no-seguro');
  await page.locator('#ubicacionPuesto').fill('Recorro el Malecón y Bocagrande');
  await page.getByRole('button', { name: 'A pie o con canasta' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();

  await page.getByText('No tengo carnet / Necesito orientación').click();
  await expect(page.getByLabel(/Cuéntanos tu situación/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continuar' })).toBeEnabled();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('No tengo carnet · revisión manual')).toBeVisible();
});

test('las 5 variantes de estado existen y ninguna aprueba sola', async ({ page }) => {
  for (const estado of ['recibida', 'en_revision', 'aprobada', 'requiere_correcciones', 'no_aprobada']) {
    await page.goto(`/registro/estado?estado=${estado}`);
    await expect(page.locator('#estado-titulo')).toBeVisible();
    await revisarAccesibilidad(page, `estado ${estado}`);
  }
  await page.goto('/registro/estado?estado=aprobada');
  await expect(page.getByText('Aprobado por revisión autorizada').first()).toBeVisible();
});
