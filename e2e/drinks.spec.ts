import { expect, test } from '@playwright/test';
import { ACCESS_TOKEN_KEY } from '../src/constants/endpoints.constants.ts';
import { cors, fakeJwt, mockCatalogApi } from './helpers.ts';

test.describe('Configuración de bebidas', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.evaluate(
      ([key, token]) => localStorage.setItem(key, token),
      [ACCESS_TOKEN_KEY, fakeJwt()],
    );
  });

  test('desde el menú lateral el administrador llega al catálogo y ve sus bebidas', async ({
    page,
  }) => {
    await mockCatalogApi(page);
    await page.goto('/menu');

    await page.getByRole('link', { name: 'Configuración de bebidas' }).click();

    await expect(page).toHaveURL(/\/drinks/);
    const table = page.getByRole('table', { name: 'Catálogo de bebidas' });
    await expect(table).toBeVisible();
    await expect(
      table.getByRole('cell', { name: 'Mojito Clásico', exact: true }),
    ).toBeVisible();
    await expect(
      table.getByRole('cell', { name: 'Ron, Coca-Cola', exact: true }),
    ).toBeVisible();
  });

  test('el administrador crea una bebida y aparece en la tabla', async ({
    page,
  }) => {
    const { createDrinkBodies } = await mockCatalogApi(page);
    await page.goto('/drinks');
    const table = page.getByRole('table', { name: 'Catálogo de bebidas' });
    await expect(table).toBeVisible();

    await page.getByRole('button', { name: 'Crear nueva bebida' }).click();
    const dialog = page.getByRole('dialog', { name: 'Crear nueva bebida' });
    await expect(dialog).toBeVisible();

    await dialog.getByLabel('Nombre').fill('Margarita');
    await dialog.getByLabel('Ingredientes').fill('Tequila, limón, sal');
    await dialog
      .getByLabel('URL de la imagen')
      .fill('https://ejemplo.com/margarita.png');
    await dialog.getByLabel('Código Modbus').fill('9');
    await dialog.getByRole('button', { name: 'Guardar' }).click();

    await expect(dialog).toBeHidden();
    await expect(
      table.getByRole('cell', { name: 'Margarita', exact: true }),
    ).toBeVisible();
    expect(createDrinkBodies).toEqual([
      {
        nombre_item: 'Margarita',
        ingredientes: 'Tequila, limón, sal',
        imagen: 'https://ejemplo.com/margarita.png',
        codigo_modbus: 9,
      },
    ]);
  });

  test('cancelar la confirmación no elimina la bebida', async ({ page }) => {
    const { deletedIds } = await mockCatalogApi(page);
    await page.goto('/drinks');

    await page.getByRole('button', { name: 'Eliminar Ron con Cola' }).click();
    const dialog = page.getByRole('dialog', { name: 'Eliminar bebida' });
    await expect(dialog).toContainText('Ron con Cola');

    await dialog.getByRole('button', { name: 'Cancelar' }).click();

    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('cell', { name: 'Ron con Cola', exact: true }),
    ).toBeVisible();
    expect(deletedIds).toEqual([]);
  });

  test('confirmar la eliminación borra la bebida, avisa del éxito y actualiza la tabla', async ({
    page,
  }) => {
    const { deletedIds } = await mockCatalogApi(page);
    await page.goto('/drinks');

    await page.getByRole('button', { name: 'Eliminar Ron con Cola' }).click();
    const dialog = page.getByRole('dialog', { name: 'Eliminar bebida' });
    await dialog.getByRole('button', { name: 'Eliminar' }).click();

    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole('cell', { name: 'Ron con Cola', exact: true }),
    ).toBeHidden();
    await expect(
      page.getByRole('cell', { name: 'Mojito Clásico', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText('La bebida se eliminó correctamente.'),
    ).toBeVisible();
    expect(deletedIds).toEqual([2]);
  });

  test('si el backend responde 404 muestra su advertencia en vez de un error genérico', async ({
    page,
  }) => {
    await mockCatalogApi(page);
    // Se registra después: Playwright da prioridad a la ruta declarada más tarde.
    await page.route('**/catalog/delete-item/*', (route) => {
      if (route.request().method() === 'OPTIONS') {
        return route.fulfill({ status: 204, headers: cors });
      }
      return route.fulfill({
        status: 404,
        contentType: 'application/json',
        headers: cors,
        body: JSON.stringify({
          detail: {
            status: 'warning',
            message: 'La bebida no existe en el catálogo',
          },
        }),
      });
    });
    await page.goto('/drinks');

    await page.getByRole('button', { name: 'Eliminar Ron con Cola' }).click();
    await page
      .getByRole('dialog', { name: 'Eliminar bebida' })
      .getByRole('button', { name: 'Eliminar' })
      .click();

    await expect(
      page.getByText('La bebida no existe en el catálogo'),
    ).toBeVisible();
    await expect(page.getByText('Atención')).toBeVisible();
  });
});
