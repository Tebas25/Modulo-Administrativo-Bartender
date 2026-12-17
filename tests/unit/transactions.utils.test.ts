import { describe, expect, it } from 'vitest';
import {
  fillDays,
  fillHours,
  percentChange,
} from '../../src/utils/transactions';

describe('fillDays', () => {
  it('devuelve un punto por cada día del rango, ambos extremos incluidos', () => {
    const points = fillDays([], '2026-03-01', '2026-03-05');

    expect(points.map((point) => point.dia)).toEqual([
      '2026-03-01',
      '2026-03-02',
      '2026-03-03',
      '2026-03-04',
      '2026-03-05',
    ]);
  });

  it('rellena con ceros los días sin ventas y conserva los datos de los demás', () => {
    const points = fillDays(
      [{ dia: '2026-03-02', pedidos: 3, ingresos: 16.5 }],
      '2026-03-01',
      '2026-03-03',
    );

    expect(points.map(({ pedidos, ingresos }) => [pedidos, ingresos])).toEqual([
      [0, 0],
      [3, 16.5],
      [0, 0],
    ]);
  });

  it('ignora los días que el backend devuelva fuera del rango', () => {
    const points = fillDays(
      [{ dia: '2026-04-01', pedidos: 9, ingresos: 9 }],
      '2026-03-01',
      '2026-03-02',
    );

    expect(points).toHaveLength(2);
    expect(points.every((point) => point.pedidos === 0)).toBe(true);
  });

  it('cruza el cambio de mes y de año sin saltarse días', () => {
    expect(
      fillDays([], '2026-12-30', '2027-01-02').map((point) => point.dia),
    ).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  });

  it('con un solo día devuelve un único punto', () => {
    expect(fillDays([], '2026-03-01', '2026-03-01')).toHaveLength(1);
  });

  it('agrega la etiqueta corta del día para el eje', () => {
    const [point] = fillDays([], '2026-03-01', '2026-03-01');

    expect(point.label).toMatch(/1/);
    expect(point.label.length).toBeGreaterThan(0);
  });
});

describe('fillHours', () => {
  it('devuelve siempre las 24 horas del día', () => {
    const points = fillHours([]);

    expect(points).toHaveLength(24);
    expect(points[0].hora).toBe(0);
    expect(points[23].hora).toBe(23);
  });

  it('rellena con cero las horas sin pedidos y conserva las demás', () => {
    const points = fillHours([
      { hora: 18, pedidos: 12 },
      { hora: 21, pedidos: 8 },
    ]);

    expect(points[18].pedidos).toBe(12);
    expect(points[21].pedidos).toBe(8);
    expect(points[0].pedidos).toBe(0);
    expect(points.reduce((total, point) => total + point.pedidos, 0)).toBe(20);
  });

  it('etiqueta cada hora con el sufijo "h"', () => {
    const points = fillHours([]);

    expect(points[0].label).toBe('0h');
    expect(points[18].label).toBe('18h');
  });
});

describe('percentChange', () => {
  it('calcula el aumento porcentual', () => {
    expect(percentChange(120, 100)).toBe(20);
  });

  it('calcula la disminución como porcentaje negativo', () => {
    expect(percentChange(80, 100)).toBe(-20);
  });

  it('devuelve 0 cuando no hay cambio', () => {
    expect(percentChange(50, 50)).toBe(0);
  });

  it('devuelve null si el periodo anterior es 0, porque no se puede dividir', () => {
    expect(percentChange(10, 0)).toBeNull();
    expect(percentChange(0, 0)).toBeNull();
  });
});
