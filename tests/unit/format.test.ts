import { describe, expect, it } from 'vitest';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatPercent,
} from '../../src/utils/format';

describe('formatCurrency', () => {
  it('da formato de dólares con dos decimales', () => {
    expect(formatCurrency(2.25)).toBe('$2.25');
    expect(formatCurrency(0)).toBe('$0.00');
  });

  it('agrupa los miles', () => {
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
  });
});

describe('formatCurrencyCompact', () => {
  it('omite los decimales cuando el monto es entero', () => {
    expect(formatCurrencyCompact(120)).toBe('$120');
  });

  it('conserva hasta dos decimales cuando los hay', () => {
    expect(formatCurrencyCompact(5.5)).toBe('$5.5');
    expect(formatCurrencyCompact(5.25)).toBe('$5.25');
  });
});

describe('formatPercent', () => {
  it('muestra el valor absoluto con coma decimal y el símbolo %', () => {
    expect(formatPercent(12.34)).toBe('12,3 %');
    expect(formatPercent(20)).toBe('20 %');
  });

  it('ignora el signo: lo agrega quien lo muestra', () => {
    expect(formatPercent(-20)).toBe('20 %');
  });
});
