import type { Level } from '../lib/format';

export type ThemeId = 'auto' | 'claro' | 'oscuro' | 'neon';
export type PaletteId = Exclude<ThemeId, 'auto'>;

export type Palette = {
  bg: string; surface: string; surface2: string; text: string; muted: string; border: string;
  accent: string; onAccent: string; accent2: string; ok: string; err: string; errBorder: string;
  selBg: string; glow: string; level: Record<Level, [bg: string, fg: string]>;
};

// Colores de los bocetos aprobados. Meca-Rey es violeta (el azul queda para Finan-Rey).
export const THEMES: Record<PaletteId, Palette> = {
  claro: {
    bg: '#F5F3FA', surface: '#FFFFFF', surface2: '#F3F1F9', text: '#1B152D', muted: '#5F5979', border: '#E5E1EF',
    accent: '#6741D9', onAccent: '#FFFFFF', accent2: '#F59F00', ok: '#2B8A3E', err: '#C92A2A', errBorder: '#F0B4B4',
    selBg: '#F5F2FF', glow: 'none',
    level: { basica: ['#FFF1DC', '#8A4B00'], medio: ['#F3F0FF', '#5F3DC4'], superior: ['#E6F6EA', '#1F6B30'] },
  },
  oscuro: {
    bg: '#110E20', surface: '#1A162E', surface2: '#24203B', text: '#ECE9F6', muted: '#A69EC0', border: '#2F2A49',
    accent: '#B197FC', onAccent: '#110E20', accent2: '#FFB347', ok: '#5BD27A', err: '#FF7070', errBorder: '#5A2A33',
    selBg: '#241D40', glow: 'none',
    level: { basica: ['#3A2A12', '#FFC978'], medio: ['#2E2558', '#D0BFFF'], superior: ['#173325', '#8EE6A6'] },
  },
  neon: {
    bg: '#07060F', surface: '#110E22', surface2: '#1A1633', text: '#F4F2FF', muted: '#ABA5D6', border: '#2E2752',
    accent: '#00E5FF', onAccent: '#07060F', accent2: '#FF4FD8', ok: '#3DFF8F', err: '#FF5277', errBorder: '#5A1A33',
    selBg: '#16123A', glow: '0 0 18px rgba(0,229,255,.5)',
    level: { basica: ['#33280C', '#FFD66B'], medio: ['#072F3A', '#7FF3FF'], superior: ['#0D2E1D', '#7DFFB5'] },
  },
};

export const THEME_LABELS: [ThemeId, string][] = [
  ['auto', 'Auto'], ['claro', 'Claro'], ['oscuro', 'Oscuro'], ['neon', 'Neón'],
];

export function cssVars(p: Palette): Record<string, string> {
  const v: Record<string, string> = {
    '--bg': p.bg, '--surface': p.surface, '--surface2': p.surface2, '--text': p.text, '--muted': p.muted,
    '--border': p.border, '--accent': p.accent, '--on-accent': p.onAccent, '--accent2': p.accent2, '--ok': p.ok,
    '--err': p.err, '--err-border': p.errBorder, '--sel-bg': p.selBg, '--glow': p.glow,
  };
  for (const [lv, [bg, fg]] of Object.entries(p.level)) {
    v[`--lv-${lv}-bg`] = bg;
    v[`--lv-${lv}-fg`] = fg;
  }
  return v;
}
