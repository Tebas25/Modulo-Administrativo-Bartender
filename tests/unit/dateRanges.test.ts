import { describe, expect, it } from 'vitest';
import {
  addDays,
  countDaysInclusive,
  formatLongDay,
  formatShortDay,
  getPreviousRange,
  getUserTimeZone,
  parseLocalDate,
  toDateInputValue,
} from '../../src/utils/date';

describe('parseLocalDate', () => {
  it('interpreta el día a medianoche en hora local', () => {
    const date = parseLocalDate('2026-03-05');

    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(2);
    expect(date.getDate()).toBe(5);
    expect(date.getHours()).toBe(0);
  });
});

describe('toDateInputValue', () => {
  it('da formato YYYY-MM-DD con ceros a la izquierda', () => {
    expect(toDateInputValue(new Date(2026, 2, 5, 15, 30))).toBe('2026-03-05');
    expect(toDateInputValue(new Date(2026, 11, 31))).toBe('2026-12-31');
  });

  it('es la inversa de parseLocalDate', () => {
    expect(toDateInputValue(parseLocalDate('2026-02-09'))).toBe('2026-02-09');
  });
});

describe('addDays', () => {
  it('suma y resta días sin modificar la fecha original', () => {
    const base = new Date(2026, 2, 5);

    expect(toDateInputValue(addDays(base, 3))).toBe('2026-03-08');
    expect(toDateInputValue(addDays(base, -5))).toBe('2026-02-28');
    expect(toDateInputValue(base)).toBe('2026-03-05');
  });

  it('cruza el cambio de año', () => {
    expect(toDateInputValue(addDays(new Date(2026, 11, 31), 1))).toBe(
      '2027-01-01',
    );
  });
});

describe('countDaysInclusive', () => {
  it('cuenta ambos extremos', () => {
    expect(countDaysInclusive('2026-03-01', '2026-03-01')).toBe(1);
    expect(countDaysInclusive('2026-03-01', '2026-03-07')).toBe(7);
  });

  it('cruza meses y años', () => {
    expect(countDaysInclusive('2026-02-25', '2026-03-03')).toBe(7);
    expect(countDaysInclusive('2026-12-30', '2027-01-02')).toBe(4);
  });
});

describe('getPreviousRange', () => {
  it('devuelve un rango de igual duración que termina el día anterior', () => {
    expect(getPreviousRange('2026-03-04', '2026-03-10')).toEqual({
      dateFrom: '2026-02-25',
      dateTo: '2026-03-03',
    });
  });

  it('con un solo día devuelve el día anterior', () => {
    expect(getPreviousRange('2026-03-10', '2026-03-10')).toEqual({
      dateFrom: '2026-03-09',
      dateTo: '2026-03-09',
    });
  });

  it('cruza el cambio de año', () => {
    expect(getPreviousRange('2027-01-01', '2027-01-03')).toEqual({
      dateFrom: '2026-12-29',
      dateTo: '2026-12-31',
    });
  });
});

describe('formatShortDay y formatLongDay', () => {
  it('dan el día corto para el eje del gráfico', () => {
    expect(formatShortDay('2026-03-21')).toMatch(/^21 mar/i);
  });

  it('dan el día completo con su día de la semana', () => {
    const text = formatLongDay('2026-03-21');

    expect(text).toMatch(/sábado/i);
    expect(text).toMatch(/21/);
    expect(text).toMatch(/marzo/i);
  });
});

describe('getUserTimeZone', () => {
  it('devuelve el nombre IANA de la zona del navegador', () => {
    expect(getUserTimeZone()).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
    expect(getUserTimeZone().length).toBeGreaterThan(0);
  });
});
