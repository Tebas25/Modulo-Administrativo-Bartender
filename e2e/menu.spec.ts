import { expect, test, type Page } from '@playwright/test';
import { ACCESS_TOKEN_KEY } from '../src/constants/endpoints.constants.ts';
import { fakeJwt, mockCatalogApi } from './helpers.ts';

// Entra a /menu y deja cargada la tabla del Cobot JAKA.
async function openJakaMenu(page: Page) {
  await page.goto('/menu');
  await page.getByRole('button', { name: 'Seleccione un cobot' }).click();
  await page.getByRole('option', { name: 'Cobot JAKA' }).click();
  const table = page.getByRole('table', { name: 'Bebidas del menú' });
  await expect(table).toBeVisible();
  return table;
}

test.describe('Configuración de menú', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.evaluate(
      ([key, token]) => localStorage.setItem(key, token),
      [ACCESS_TOKEN_KEY, fakeJwt()],
    );
  });

  test('el administrador elige un cobot, ve su menú y cambia la disponibilidad de una bebida', async ({
    page,
  }) => {
    const { patchBodies } = await mockCatalogApi(page);

    await page.goto('/menu');
    await expect(
      page.getByText('Elija un cobot para ver y configurar su menú.'),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Seleccione un cobot' }).click();
    await page.getByRole('option', { name: 'Cobot JAKA' }).click();

    const mojito = page.getByRole('switch', {
      name: 'Disponibilidad de Mojito Clásico',
    });
    await expect(mojito).toHaveAttribute('aria-checked', 'true');

    await mojito.click();

    await expect(mojito).toHaveAttribute('aria-checked', 'false');
    expect(patchBodies).toEqual([
      {
        item_state: false,
        item_name: 'Mojito Clásico',
        id_cobot: 'CBT000T',
      },
    ]);
  });

  test('el administrador edita el precio de una bebida y ve el nuevo valor en la tabla', async ({
    page,
  }) => {
    const { priceBodies } = await mockCatalogApi(page);
    const table = await openJakaMenu(page);
    await expect(table.getByText('$5.50', { exact: true })).toBeVisible();

    await page
      .getByRole('button', { name: 'Editar precio de Mojito Clásico' })
      .click();
    const input = page.getByRole('textbox', {
      name: 'Nuevo precio de Mojito Clásico',
    });
    await expect(input).toHaveValue('5.50');

    await input.fill('7,5');
    await page
      .getByRole('button', { name: 'Guardar precio de Mojito Clásico' })
      .click();

    await expect(input).toBeHidden();
    await expect(table.getByText('$7.50', { exact: true })).toBeVisible();
    await expect(table.getByText('$5.50', { exact: true })).toBeHidden();
    await expect(
      page.getByText(/El nuevo precio de Mojito Clásico es \$7\.50/),
    ).toBeVisible();
    expect(priceBodies).toEqual([
      {
        item_price: 7.5,
        item_name: 'Mojito Clásico',
        id_cobot: 'CBT000T',
      },
    ]);
  });

  test('un precio inválido no se envía, se explica el motivo y Escape cancela la edición', async ({
    page,
  }) => {
    const { priceBodies } = await mockCatalogApi(page);
    const table = await openJakaMenu(page);

    await page
      .getByRole('button', { name: 'Editar precio de Mojito Clásico' })
      .click();
    const input = page.getByRole('textbox', {
      name: 'Nuevo precio de Mojito Clásico',
    });
    await input.fill('-3');

    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(
      page.getByRole('button', { name: 'Guardar precio de Mojito Clásico' }),
    ).toBeDisabled();

    await input.press('Enter');
    await expect(
      page.getByText('El precio no puede ser negativo.'),
    ).toBeVisible();
    expect(priceBodies).toEqual([]);

    await input.press('Escape');

    await expect(input).toBeHidden();
    await expect(table.getByText('$5.50', { exact: true })).toBeVisible();
    expect(priceBodies).toEqual([]);
  });

  test('el administrador crea una nueva bebida en el catálogo general', async ({
    page,
  }) => {
    const { createDrinkBodies } = await mockCatalogApi(page);
    await page.goto('/menu');

    await page.getByRole('button', { name: 'Crear nueva bebida' }).click();

    const dialog = page.getByRole('dialog', { name: 'Crear nueva bebida' });
    await expect(dialog).toBeVisible();

    await dialog.getByLabel('Nombre').fill('Ron con Cola');
    await dialog.getByLabel('Ingredientes').fill('Ron, Coca-Cola');
    await dialog
      .getByLabel('URL de la imagen')
      .fill('https://ejemplo.com/ron.png');
    await dialog.getByLabel('Código Modbus').fill('7');

    await dialog.getByRole('button', { name: 'Guardar' }).click();

    await expect(dialog).toBeHidden();
    expect(createDrinkBodies).toEqual([
      {
        nombre_item: 'Ron con Cola',
        ingredientes: 'Ron, Coca-Cola',
        imagen: 'https://ejemplo.com/ron.png',
        codigo_modbus: 7,
      },
    ]);
  });

  test('el administrador añade una bebida existente al menú de un cobot', async ({
    page,
  }) => {
    const { addMenuBodies } = await mockCatalogApi(page);
    await page.goto('/menu');

    await page.getByRole('button', { name: 'Añadir bebida al menú' }).click();

    const dialog = page.getByRole('dialog', {
      name: 'Agregar bebidas al menú',
    });
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: /Cobot/i }).click();
    await dialog.getByRole('option', { name: 'Cobot JAKA' }).click();

    await dialog.getByRole('button', { name: /Bebida/i }).click();
    await dialog.getByRole('option', { name: 'Ron con Cola' }).click();

    await dialog.getByLabel('Precio').fill('5.5');
    await dialog.getByRole('button', { name: 'Guardar' }).click();

    await expect(dialog).toBeHidden();
    expect(addMenuBodies).toEqual([
      {
        nombre_item: 'Ron con Cola',
        id_cobot: 'CBT000T',
        precio_item: 5.5,
      },
    ]);
  });
});
