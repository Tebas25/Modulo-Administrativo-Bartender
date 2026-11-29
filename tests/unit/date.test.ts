import { describe, expect, it } from 'vitest';
import {
  endOfLocalDayIso,
  formatDateTime,
  parseBackendDate,
  startOfLocalDayIso,
} from '../../src/utils/date';

describe('parseBackendDate', () => {
  it('interpreta como UTC una fecha ISO sin zona horaria', () => {
    expect(parseBackendDate('2026-03-01T10:00:00').toISOString()).toBe(
      '2026-03-01T10:00:00.000Z',
    );
  });

  it('recorta las fracciones de segundo a milisegundos', () => {
    expect(parseBackendDate('2026-03-01T10:00:00.123456').toISOString()).toBe(
      '2026-03-01T10:00:00.123Z',
    );
  });

  it('respeta la zona horaria cuando ya viene en la cadena', () => {
    expect(parseBackendDate('2026-03-01T10:00:00Z').toISOString()).toBe(
      '2026-03-01T10:00:00.000Z',
    );
    expect(parseBackendDate('2026-03-01T10:00:00-05:00').toISOString()).toBe(
      '2026-03-01T15:00:00.000Z',
    );
    expect(parseBackendDate('2026-03-01T10:00:00+0200').toISOString()).toBe(
      '2026-03-01T08:00:00.000Z',
    );
  });

  it('no agrega zona horaria a una fecha sin hora', () => {
    expect(parseBackendDate('2026-03-01').toISOString()).toBe(
      '2026-03-01T00:00:00.000Z',
    );
  });
});

describe('formatDateTime', () => {
  it('formatea una fecha válida en es-EC con fecha y hora', () => {
    const expected = new Intl.DateTimeFormat('es-EC', {
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date('2026-03-01T10:00:00Z'));

    expect(formatDateTime('2026-03-01T10:00:00Z')).toBe(expected);
  });

  it('devuelve el texto original cuando no es una fecha válida', () => {
    expect(formatDateTime('no-es-fecha')).toBe('no-es-fecha');
  });
});

describe('startOfLocalDayIso / endOfLocalDayIso', () => {
  it('devuelve la medianoche local del día en ISO', () => {
    expect(startOfLocalDayIso('2026-03-01')).toBe(
      new Date(2026, 2, 1, 0, 0, 0, 0).toISOString(),
    );
  });

  it('devuelve el último milisegundo local del día en ISO', () => {
    expect(endOfLocalDayIso('2026-03-01')).toBe(
      new Date(2026, 2, 1, 23, 59, 59, 999).toISOString(),
    );
  });
});
