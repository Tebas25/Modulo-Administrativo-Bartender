const HAS_TIMEZONE = /(Z|[+-]\d{2}:?\d{2})$/i;
const EXTRA_FRACTION_DIGITS = /(\.\d{3})\d+/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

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

/** Muestra la fecha del backend en la hora local del usuario. */
export function formatDateTime(value: string): string {
  const date = parseBackendDate(value);
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date);
}

/** 'YYYY-MM-DD' (día local) → inicio de ese día como ISO UTC. */
export const startOfLocalDayIso = (day: string): string =>
  new Date(`${day}T00:00:00`).toISOString();

/** 'YYYY-MM-DD' (día local) → fin de ese día como ISO UTC. */
export const endOfLocalDayIso = (day: string): string =>
  new Date(`${day}T23:59:59.999`).toISOString();

// ---------- Días locales ('YYYY-MM-DD') ----------

/** Zona horaria del navegador (por ejemplo "America/Guayaquil"). */
export function getUserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

/** 'YYYY-MM-DD' → Date a medianoche, hora local. */
export function parseLocalDate(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

/** Date → 'YYYY-MM-DD' en hora local (valor para <input type="date">). */
export function toDateInputValue(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Cantidad de días del rango, contando el primero y el último. */
export function countDaysInclusive(dateFrom: string, dateTo: string): number {
  const diff =
    parseLocalDate(dateTo).getTime() - parseLocalDate(dateFrom).getTime();
  return Math.round(diff / MS_PER_DAY) + 1;
}

/** Rango de igual duración que termina el día anterior a `dateFrom`. */
export function getPreviousRange(dateFrom: string, dateTo: string) {
  const days = countDaysInclusive(dateFrom, dateTo);
  const previousTo = addDays(parseLocalDate(dateFrom), -1);
  const previousFrom = addDays(previousTo, -(days - 1));
  return {
    dateFrom: toDateInputValue(previousFrom),
    dateTo: toDateInputValue(previousTo),
  };
}

const shortDayFormatter = new Intl.DateTimeFormat('es-EC', {
  day: 'numeric',
  month: 'short',
});
const longDayFormatter = new Intl.DateTimeFormat('es-EC', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** '2026-11-21' → "21 nov" */
export const formatShortDay = (day: string): string =>
  shortDayFormatter.format(parseLocalDate(day));

/** '2026-11-21' → "sábado, 21 de noviembre" */
export const formatLongDay = (day: string): string =>
  longDayFormatter.format(parseLocalDate(day));
