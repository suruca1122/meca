// Ejercicios de refuerzo con las teclas que más falla el alumno (apartado 4.4 de la spec).
import type { PracticeResult } from '../data/practice';

/** Teclas con 2 fallos o más en los resultados dados, de más a menos falladas (como mucho `max`). */
export function weakKeys(results: Pick<PracticeResult, 'keyErrors'>[], max = 5): string[] {
  const total: Record<string, number> = {};
  for (const r of results) for (const [k, n] of Object.entries(r.keyErrors ?? {})) total[k] = (total[k] ?? 0) + n;
  return Object.entries(total)
    .filter(([k, n]) => n >= 2 && k !== ' ' && k !== '\n')
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'es'))
    .slice(0, max)
    .map(([k]) => k);
}

/** Generador pseudoaleatorio reproducible (mulberry32). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Texto de unas `length` pulsaciones (±20) con palabras que contienen alguna de las teclas.
 * Si una tecla es una mayúscula, la palabra se escribe con mayúscula inicial. Devuelve '' si no hay palabras.
 */
export function buildReinforcement(keys: string[], words: string[], seed: number, length = 250): string {
  const lower = keys.map((k) => k.toLowerCase());
  const candidates = words
    .map((w) => {
      const i = lower.findIndex((k) => w.includes(k));
      if (i < 0) return null;
      const k = keys[i];
      return k !== k.toLowerCase() && w.startsWith(lower[i]) ? w[0].toUpperCase() + w.slice(1) : w;
    })
    .filter((w): w is string => w !== null);
  if (candidates.length === 0) return '';
  const next = seededRandom(seed);
  const out: string[] = [];
  let size = 0;
  for (let tries = 0; size < length - 20 && tries < 1000; tries++) {
    const w = candidates[Math.floor(next() * candidates.length)];
    const add = (out.length ? 1 : 0) + w.length;
    if (size + add > length + 20) continue;
    out.push(w);
    size += add;
  }
  return out.join(' ');
}
