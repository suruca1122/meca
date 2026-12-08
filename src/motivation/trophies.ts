// Trofeos automáticos (plan 5, decisión 7). Se recalculan con las prácticas: no se guardan.
import type { MyExam } from '../data/exams';
import type { GameResult } from '../data/games';
import type { PracticeResult } from '../data/practice';
import type { LessonStatus } from '../practice/progress';
import { netPpm } from '../practice/quality';
import { bestStreak } from './streak';

export type TrophyIcon = 'check' | 'flame' | 'bolt' | 'target' | 'star' | 'clock' | 'book' | 'flag';
export type Trophy = { id: string; name: string; description: string; icon: TrophyIcon };
export type TrophyCtx = { results: PracticeResult[]; lessons: LessonStatus[]; exams: MyExam[]; today: string; games?: GameResult[] };

type Def = Trophy & { check: (c: Derived) => boolean };
type Derived = TrophyCtx & { played: GameResult[]; bestPpm: number; bestNet: number; best: number; hours: number; perfect: number; a98: boolean };

const upTo = (n: number) => (c: Derived) => c.lessons.slice(0, n).every((l) => l.state === 'passed');

const DEFS: Def[] = [
  { id: 'l3', name: 'Fila guía', description: 'Lecciones 1–3 superadas', icon: 'check', check: upTo(3) },
  { id: 'l4', name: 'Todas las filas', description: 'Lecciones 1–4 superadas', icon: 'check', check: upTo(4) },
  { id: 'l6', name: 'Mayúsculas y tildes', description: 'Lecciones 1–6 superadas', icon: 'check', check: upTo(6) },
  { id: 'l9', name: 'Números y símbolos', description: 'Lecciones 1–9 superadas', icon: 'check', check: upTo(9) },
  { id: 'l12', name: 'Frases', description: 'Lecciones 1–12 superadas', icon: 'book', check: upTo(12) },
  { id: 'l16', name: 'Correos y cartas', description: 'Lecciones 1–16 superadas', icon: 'book', check: upTo(16) },
  { id: 'l20', name: 'Todas las lecciones', description: 'Las 20 lecciones superadas', icon: 'flag', check: upTo(20) },
  { id: 'perfect', name: 'Sin fallos', description: 'Un ejercicio de lección sin errores', icon: 'target', check: (c) => c.perfect >= 1 },
  { id: 'perfect5', name: 'Mano firme', description: '5 ejercicios de lección sin errores', icon: 'target', check: (c) => c.perfect >= 5 },
  { id: 'p100', name: '100 PPM', description: 'Primera vez a 100', icon: 'bolt', check: (c) => c.bestPpm >= 100 },
  { id: 'p125', name: '125 PPM', description: 'Primera vez a 125', icon: 'bolt', check: (c) => c.bestPpm >= 125 },
  { id: 'p150', name: 'Velocista', description: 'Llega a 150 PPM', icon: 'bolt', check: (c) => c.bestPpm >= 150 },
  { id: 'p175', name: '175 PPM', description: 'Llega a 175 PPM', icon: 'bolt', check: (c) => c.bestPpm >= 175 },
  { id: 'p200', name: 'Rayo', description: 'Llega a 200 PPM', icon: 'bolt', check: (c) => c.bestPpm >= 200 },
  { id: 'p250', name: 'Velocidad del sonido', description: 'Llega a 250 PPM', icon: 'bolt', check: (c) => c.bestPpm >= 250 },
  { id: 'net75', name: '75 netas', description: 'Llega a 75 PPM netas', icon: 'target', check: (c) => c.bestNet >= 75 },
  { id: 'net100', name: '100 netas', description: 'Llega a 100 PPM netas', icon: 'target', check: (c) => c.bestNet >= 100 },
  { id: 'net125', name: '125 netas', description: 'Llega a 125 PPM netas', icon: 'target', check: (c) => c.bestNet >= 125 },
  { id: 'net150', name: '150 netas', description: 'Llega a 150 PPM netas', icon: 'target', check: (c) => c.bestNet >= 150 },
  { id: 's3', name: 'Racha de 3', description: '3 días seguidos', icon: 'flame', check: (c) => c.best >= 3 },
  { id: 's5', name: 'Racha de 5', description: '5 días seguidos', icon: 'flame', check: (c) => c.best >= 5 },
  { id: 's10', name: 'Racha de 10', description: '10 días seguidos', icon: 'flame', check: (c) => c.best >= 10 },
  { id: 's20', name: 'Racha de 20', description: '20 días seguidos', icon: 'flame', check: (c) => c.best >= 20 },
  { id: 't1h', name: 'Primera hora', description: '1 hora practicando', icon: 'clock', check: (c) => c.hours >= 1 },
  { id: 't5h', name: '5 horas', description: '5 horas practicando', icon: 'clock', check: (c) => c.hours >= 5 },
  { id: 't10h', name: '10 horas', description: '10 horas practicando', icon: 'clock', check: (c) => c.hours >= 10 },
  { id: 't25h', name: '25 horas', description: '25 horas practicando', icon: 'clock', check: (c) => c.hours >= 25 },
  { id: 'n1', name: 'Primera práctica', description: 'Tu primer ejercicio', icon: 'star', check: (c) => c.results.length >= 1 },
  { id: 'n50', name: '50 ejercicios', description: '50 ejercicios terminados', icon: 'star', check: (c) => c.results.length >= 50 },
  { id: 'n200', name: '200 ejercicios', description: '200 ejercicios terminados', icon: 'star', check: (c) => c.results.length >= 200 },
  { id: 'a98', name: 'Precisión 98', description: '10 prácticas seguidas al 98 %', icon: 'target', check: (c) => c.a98 },
  { id: 'text', name: 'Gran lectura', description: 'Un texto de tu profesor/a', icon: 'book', check: (c) => c.results.some((r) => r.source === 'custom') },
  { id: 'reinf', name: 'Refuerzo', description: '5 prácticas de refuerzo', icon: 'target', check: (c) => c.results.filter((r) => r.source === 'reinforcement').length >= 5 },
  { id: 'g5', name: 'Los cinco juegos', description: 'Has jugado a los cinco juegos', icon: 'star', check: (c) => new Set(c.played.map((g) => g.game)).size >= 5 },
  { id: 'rain300', name: 'Diluvio', description: '300 puntos en Lluvia de palabras', icon: 'bolt', check: (c) => c.played.some((g) => g.game === 'rain' && g.score >= 300) },
  { id: 'wave5', name: 'Invencible', description: 'Oleada 5 en Defiende la base', icon: 'flag', check: (c) => c.played.some((g) => g.game === 'defense' && g.level >= 5) },
  { id: 'exam5', name: 'Examen superado', description: '5 o más en un examen', icon: 'flag', check: (c) => c.exams.some((e) => e.grade !== null && e.grade >= 5) },
];

export const TROPHIES: Trophy[] = DEFS.map(({ id, name, description, icon }) => ({ id, name, description, icon }));

function tenInARow(results: PracticeResult[]): boolean {
  let run = 0;
  for (const r of [...results].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    run = r.accuracy >= 0.98 ? run + 1 : 0;
    if (run >= 10) return true;
  }
  return false;
}

export function earnedTrophies(ctx: TrophyCtx): Set<string> {
  const d: Derived = {
    ...ctx,
    played: ctx.games ?? [],
    bestPpm: ctx.results.length ? Math.max(...ctx.results.map((r) => r.ppm)) : 0,
    bestNet: ctx.results.length ? Math.max(...ctx.results.map(netPpm)) : 0,
    best: bestStreak(ctx.results),
    hours: ctx.results.reduce((a, r) => a + r.durationMs, 0) / 3_600_000,
    perfect: ctx.results.filter((r) => r.source === 'lesson' && r.errors === 0).length,
    a98: tenInARow(ctx.results),
  };
  return new Set(DEFS.filter((t) => t.check(d)).map((t) => t.id));
}
