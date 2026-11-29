const HAS_TIMEZONE = /(Z|[+-]\d{2}:?\d{2})$/i;
const EXTRA_FRACTION_DIGITS = /(\.\d{3})\d+/;

export function parseBackendDate(value: string): Date {
  let normalized = value.replace(EXTRA_FRACTION_DIGITS, '$1');
  if (normalized.includes('T') && !HAS_TIMEZONE.test(normalized)) {
    normalized += 'Z';
  }
  return new Date(normalized);
}

const dateTimeFormatter = new Intl.DateTimeFormat('es-EC', {
  dateStyle: 'medium',
  timeStyle: 'medium',
});

export function formatDateTime(value: string): string {
  const date = parseBackendDate(value);
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date);
}

export const startOfLocalDayIso = (day: string): string =>
  new Date(`${day}T00:00:00`).toISOString();

export const endOfLocalDayIso = (day: string): string =>
  new Date(`${day}T23:59:59.999`).toISOString();
