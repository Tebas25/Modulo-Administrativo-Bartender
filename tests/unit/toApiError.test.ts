import { describe, expect, it } from 'vitest';
import { ApiError } from '../../src/api/errors/ApiErrors';
import { toApiError } from '../../src/api/errors/toApiError';
import { httpError, networkError } from '../helpers/catalog';

const UNAVAILABLE = 'Servicio no disponible';

describe('toApiError', () => {
  it('ante un 4xx con detalle usa el mensaje y la severidad del backend', () => {
    const cause = httpError(404, {
      detail: { status: 'warning', message: 'La bebida no existe' },
    });

    const result = toApiError(cause, UNAVAILABLE);

    expect(result).toBeInstanceOf(ApiError);
    expect(result).toMatchObject({
      message: 'La bebida no existe',
      severity: 'warning',
      statusCode: 404,
    });
    expect(result.cause).toBe(cause);
  });

  it('si el detalle no trae severidad, usa "error"', () => {
    const result = toApiError(
      httpError(409, { detail: { message: 'Bebida en uso' } }),
      UNAVAILABLE,
    );

    expect(result).toMatchObject({
      message: 'Bebida en uso',
      severity: 'error',
    });
  });

  it('un 5xx usa el mensaje de no disponible aunque traiga detalle', () => {
    const result = toApiError(
      httpError(500, {
        detail: { status: 'warning', message: 'Traza interna' },
      }),
      UNAVAILABLE,
    );

    expect(result).toMatchObject({
      message: UNAVAILABLE,
      severity: 'error',
      statusCode: 500,
    });
  });

  it.each([
    ['sin cuerpo', undefined],
    ['con cuerpo vacío', {}],
    ['con detalle sin mensaje', { detail: { status: 'warning' } }],
    ['con mensaje que no es texto', { detail: { message: 42 } }],
  ])('un 4xx %s cae al mensaje de no disponible', (_caso, data) => {
    const result = toApiError(httpError(400, data), UNAVAILABLE);

    expect(result.message).toBe(UNAVAILABLE);
    expect(result.severity).toBe('error');
    expect(result.statusCode).toBe(400);
  });

  it('sin respuesta del servidor devuelve no disponible, sin código, y conserva la causa', () => {
    const cause = networkError();

    const result = toApiError(cause, UNAVAILABLE);

    expect(result.message).toBe(UNAVAILABLE);
    expect(result.statusCode).toBeUndefined();
    expect(result.cause).toBe(cause);
  });

  it('un error que no es de Axios también se convierte en ApiError', () => {
    const cause = new TypeError('fallo inesperado');

    const result = toApiError(cause, UNAVAILABLE);

    expect(result).toBeInstanceOf(ApiError);
    expect(result.message).toBe(UNAVAILABLE);
    expect(result.cause).toBe(cause);
  });
});
