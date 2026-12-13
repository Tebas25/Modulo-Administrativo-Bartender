import type { Page, Route } from '@playwright/test';

// Cabeceras CORS para las respuestas simuladas (el frontend y Kong están en puertos distintos).
export const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type',
  'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
};

const base64url = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

export const fakeJwt = () =>
  `${base64url({ alg: 'RS256', typ: 'JWT' })}.${base64url({
    sub: '1',
    exp: Math.floor(Date.now() / 1000) + 3600,
  })}.firma`;

const json = (body: unknown) => ({
  status: 200,
  contentType: 'application/json',
  headers: cors,
  body: JSON.stringify(body),
});

const handleCorsOrJson = (
  route: Route,
  captureList: unknown[],
  responseBody: unknown,
) => {
  if (route.request().method() === 'OPTIONS') {
    return route.fulfill({ status: 204, headers: cors });
  }
  captureList.push(route.request().postDataJSON());
  return route.fulfill(json(responseBody));
};

interface CatalogItem {
  id_item: number;
  nombre_item: string;
  ingredientes: string;
  codigo_modbus: number;
}

interface NewDrinkBody {
  nombre_item: string;
  ingredientes: string;
  codigo_modbus: number;
}

export async function mockCatalogApi(page: Page) {
  const patchBodies: unknown[] = [];
  const priceBodies: unknown[] = [];
  const createDrinkBodies: unknown[] = [];
  const addMenuBodies: unknown[] = [];
  const deletedIds: number[] = [];

  let nextId = 3;
  let catalog: CatalogItem[] = [
    {
      id_item: 1,
      nombre_item: 'Mojito Clásico',
      ingredientes: 'Ron, menta, lima, soda',
      codigo_modbus: 1,
    },
    {
      id_item: 2,
      nombre_item: 'Ron con Cola',
      ingredientes: 'Ron, Coca-Cola',
      codigo_modbus: 7,
    },
  ];

  await page.route('**/catalog/cobots', (route) =>
    route.fulfill(
      json({ items: [{ id_cobot: 'CBT000T', nombre_cobot: 'Cobot JAKA' }] }),
    ),
  );

  await page.route('**/admin/catalog/get/CBT000T', (route) =>
    route.fulfill(
      json({
        items: [
          {
            nombre_item: 'Mojito Clásico',
            precio_item: '5.50',
            estado: true,
            codigo_modbus: 1,
          },
          {
            nombre_item: 'Cerveza Artesanal',
            precio_item: '3.50',
            estado: false,
            codigo_modbus: 2,
          },
        ],
      }),
    ),
  );

  await page.route('**/catalog/all-items', (route) =>
    route.fulfill(json({ items: catalog, total: catalog.length })),
  );

  await page.route('**/catalog/update-state', (route) =>
    handleCorsOrJson(route, patchBodies, {
      status: 'success',
      message: 'Estado actualizado',
    }),
  );

  await page.route('**/catalog/update-price', (route) =>
    handleCorsOrJson(route, priceBodies, {
      status: 'success',
      message: 'Precio actualizado',
    }),
  );

  await page.route('**/catalog/add-item', (route) => {
    if (route.request().method() === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: cors });
    }
    const body = route.request().postDataJSON() as NewDrinkBody;
    createDrinkBodies.push(body);
    catalog = [
      ...catalog,
      {
        id_item: nextId++,
        nombre_item: body.nombre_item,
        ingredientes: body.ingredientes,
        codigo_modbus: body.codigo_modbus,
      },
    ];
    return route.fulfill(json({ mensaje: 'Item creado correctamente' }));
  });

  await page.route('**/catalog/delete-item/*', (route) => {
    if (route.request().method() === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: cors });
    }
    const id = Number(route.request().url().split('/').pop());
    deletedIds.push(id);
    catalog = catalog.filter((item) => item.id_item !== id);
    return route.fulfill(
      json({ status: 'success', message: 'Bebida eliminada' }),
    );
  });

  await page.route('**/catalog/update-item/new', (route) =>
    handleCorsOrJson(route, addMenuBodies, {
      mensaje: 'Bebida agregada al menú correctamente',
    }),
  );

  return {
    patchBodies,
    priceBodies,
    createDrinkBodies,
    addMenuBodies,
    deletedIds,
  };
}
