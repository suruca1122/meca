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
