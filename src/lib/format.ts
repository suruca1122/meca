export type Level = 'basica' | 'medio' | 'superior';

export const LEVELS: Level[] = ['basica', 'medio', 'superior'];

const NAMES: Record<Level, string> = { basica: 'FP Básica', medio: 'Grado Medio', superior: 'Grado Superior' };
const SHORT: Record<Level, string> = { basica: 'Básica', medio: 'Medio', superior: 'Superior' };

export function levelName(l: Level): string {
  return NAMES[l];
}

export function levelShort(l: Level): string {
  return SHORT[l];
}

export function groupCode(l: Level, n: number): string {
  return `${SHORT[l]} ${n}`;
}

const DATE = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export function formatDate(iso: string): string {
  return DATE.format(new Date(iso));
}

/** «3 h 40 min», «1 h», «40 min» o «0 min». */
export function formatDuration(ms: number): string {
  const total = Math.round(ms / 60_000);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Proporción con un decimal: 0,021 → «2,1 %». */
export function formatRate(x: number): string {
  return `${(Math.round(x * 1000) / 10).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`;
}

const DAY_MONTH = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', day: 'numeric', month: 'long' });

/** 'aaaa-mm-dd' → «20 de marzo». */
export function formatDayMonth(date: string): string {
  return DAY_MONTH.format(new Date(`${date}T12:00:00Z`));
}
