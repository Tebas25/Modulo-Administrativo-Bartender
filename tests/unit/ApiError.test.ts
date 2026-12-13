import { describe, expect, it } from 'vitest';
import { ApiError } from '../../src/api/errors/ApiErrors';

describe('ApiError', () => {
  it('es un Error con el nombre "ApiError"', () => {
    const error = new ApiError('Algo falló');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.name).toBe('ApiError');
    expect(error.message).toBe('Algo falló');
  });

  it('por defecto usa severidad "error" y no tiene código HTTP', () => {
    const error = new ApiError('Algo falló');

    expect(error.severity).toBe('error');
    expect(error.statusCode).toBeUndefined();
  });

  it('conserva severidad, código HTTP y causa', () => {
    const cause = new TypeError('origen');

    const error = new ApiError('No existe', 'warning', 404, { cause });

    expect(error.severity).toBe('warning');
    expect(error.statusCode).toBe(404);
    expect(error.cause).toBe(cause);
  });
});
