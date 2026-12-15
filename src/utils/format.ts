const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});


const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const percentFormatter = new Intl.NumberFormat('es-EC', {
  maximumFractionDigits: 1,
});

export const formatCurrency = (value: number): string =>
  currencyFormatter.format(value);

export const formatCurrencyCompact = (value: number): string =>
  compactCurrencyFormatter.format(value);

export const formatPercent = (value: number): string =>
  `${percentFormatter.format(Math.abs(value))} %`;
