// Catálogo del avatar de piloto (plan 5, decisión 8). Lo cosmético se comprueba solo en el navegador.
import type { AvatarConfig } from '../data/motivation';
import { TROPHIES } from './trophies';

export type Part = keyof AvatarConfig;
export type Unlock = { level: number } | { trophy: string } | { goal: true };
export type Phase = 'walker' | 'car' | 'f1';
/** `phase`: solo para las mejoras, que se dibujan en esa fase. */
export type Piece = { id: string; part: Part; name: string; value: string; unlock: Unlock; phase?: Phase };

/** Fases del avatar según el nivel de piloto. */
export const PHASES: { id: Phase; name: string; from: number }[] = [
  { id: 'walker', name: 'A pie', from: 1 }, { id: 'car', name: 'Utilitario', from: 5 }, { id: 'f1', name: 'Fórmula uno', from: 12 },
];
export function phaseOf(level: number): Phase {
  return [...PHASES].reverse().find((p) => level >= p.from)!.id;
}

const L = (level: number): Unlock => ({ level });
const T = (trophy: string): Unlock => ({ trophy });
const G: Unlock = { goal: true };

export const PART_LABELS: Record<Part, string> = {
  body: 'Chica o chico', skin: 'Color de piel', car: 'Color', helmet: 'Casco / gorra', upgrade: 'Mejoras', sticker: 'Pegatina', accessory: 'Accesorio', visor: 'Visera', trail: 'Estela',
};

export const PIECES: Piece[] = [
  { id: 'b-neutro', part: 'body', name: 'Sin indicar', value: 'neutro', unlock: L(1) },
  { id: 'b-chica', part: 'body', name: 'Chica', value: 'chica', unlock: L(1) },
  { id: 'b-chico', part: 'body', name: 'Chico', value: 'chico', unlock: L(1) },
  { id: 'k-muy-clara', part: 'skin', name: 'Piel muy clara', value: '#F6D7BF', unlock: L(1) },
  { id: 'k-clara', part: 'skin', name: 'Piel clara', value: '#F1C27D', unlock: L(1) },
  { id: 'k-media', part: 'skin', name: 'Piel media', value: '#D29A6B', unlock: L(1) },
  { id: 'k-morena', part: 'skin', name: 'Piel morena', value: '#A86B42', unlock: L(1) },
  { id: 'k-oscura', part: 'skin', name: 'Piel oscura', value: '#6B4226', unlock: L(1) },
  { id: 'h-azul', part: 'helmet', name: 'Casco azul', value: '#3B5BDB', unlock: L(1) },
  { id: 'h-rojo', part: 'helmet', name: 'Casco rojo', value: '#E03131', unlock: L(1) },
  { id: 'h-verde', part: 'helmet', name: 'Casco verde', value: '#2F9E44', unlock: L(2) },
  { id: 'h-naranja', part: 'helmet', name: 'Casco naranja', value: '#F08C00', unlock: L(3) },
  { id: 'h-morado', part: 'helmet', name: 'Casco morado', value: '#7048E8', unlock: L(4) },
  { id: 'h-negro', part: 'helmet', name: 'Casco negro', value: '#212529', unlock: L(6) },
  { id: 'h-blanco', part: 'helmet', name: 'Casco blanco', value: '#F1F3F5', unlock: L(8) },
  { id: 'h-dorado', part: 'helmet', name: 'Casco dorado', value: '#E8B10C', unlock: L(12) },
  { id: 'c-azul', part: 'car', name: 'Color azul', value: '#3B5BDB', unlock: L(1) },
  { id: 'c-verde', part: 'car', name: 'Color verde', value: '#2F9E44', unlock: L(2) },
  { id: 'c-amarillo', part: 'car', name: 'Color naranja', value: '#F76707', unlock: L(3) }, // antes «amarillo»: mismo id
  { id: 'c-rojo', part: 'car', name: 'Color rojo', value: '#E03131', unlock: L(4) },
  { id: 'c-blanco', part: 'car', name: 'Color blanco', value: '#F1F3F5', unlock: L(5) },
  { id: 'c-morado', part: 'car', name: 'Color morado', value: '#7048E8', unlock: L(6) },
  { id: 'c-negro', part: 'car', name: 'Color negro', value: '#212529', unlock: L(7) },
  { id: 'c-rosa', part: 'car', name: 'Color rosa', value: '#E64980', unlock: L(8) },
  { id: 'c-plata', part: 'car', name: 'Color plata', value: '#ADB5BD', unlock: L(9) },
  { id: 'c-turquesa', part: 'car', name: 'Color turquesa', value: '#12B886', unlock: L(10) },
  { id: 'c-granate', part: 'car', name: 'Color granate', value: '#862E2E', unlock: L(11) },
  { id: 'c-lima', part: 'car', name: 'Color lima', value: '#82C91E', unlock: L(12) },
  { id: 'c-celeste', part: 'car', name: 'Color celeste', value: '#4DABF7', unlock: L(13) },
  { id: 'c-bronce', part: 'car', name: 'Color bronce', value: '#A0632B', unlock: L(14) },
  { id: 'c-carbono', part: 'car', name: 'Color carbono', value: '#495057', unlock: L(15) },
  { id: 'c-cian', part: 'car', name: 'Color cian', value: '#15AABF', unlock: L(16) },
  { id: 'c-coral', part: 'car', name: 'Color coral', value: '#FF8787', unlock: L(17) },
  { id: 'c-violeta', part: 'car', name: 'Color violeta', value: '#9C36B5', unlock: L(18) },
  { id: 'c-noche', part: 'car', name: 'Color azul noche', value: '#1C2E5C', unlock: L(19) },
  { id: 'c-dorado', part: 'car', name: 'Color dorado', value: '#E8B10C', unlock: L(20) },
  { id: 'v-clara', part: 'visor', name: 'Visera clara', value: '#D0EBFF', unlock: L(1) },
  { id: 'v-oscura', part: 'visor', name: 'Visera oscura', value: '#343A40', unlock: L(2) },
  { id: 'v-espejo', part: 'visor', name: 'Visera de espejo', value: '#FFD43B', unlock: T('p150') },
  { id: 's-ninguna', part: 'sticker', name: 'Sin pegatina', value: '', unlock: L(1) },
  { id: 's-rayo', part: 'sticker', name: 'Pegatina de rayo', value: '⚡', unlock: T('p100') },
  { id: 's-estrella', part: 'sticker', name: 'Pegatina de estrella', value: '★', unlock: L(3) },
  { id: 's-siete', part: 'sticker', name: 'Pegatina del 7', value: '7', unlock: L(5) },
  { id: 's-llama', part: 'sticker', name: 'Pegatina de llama', value: '🔥', unlock: T('s5') },
  { id: 's-bandera', part: 'sticker', name: 'Pegatina de bandera', value: '🏁', unlock: T('l3') },
  { id: 's-crack', part: 'sticker', name: 'Pegatina «Crack»', value: 'CRACK', unlock: L(3) },
  { id: 's-pro', part: 'sticker', name: 'Pegatina «Pro»', value: 'PRO', unlock: L(7) },
  { id: 's-lider', part: 'sticker', name: 'Pegatina «Líder»', value: 'LÍDER', unlock: T('p150') },
  { id: 's-imparable', part: 'sticker', name: 'Pegatina «Imparable»', value: 'IMPARABLE', unlock: T('s20') },
  { id: 's-campeon', part: 'sticker', name: 'Pegatina «Victoria»', value: 'VICTORIA', unlock: T('l20') },
  { id: 's-leyenda', part: 'sticker', name: 'Pegatina «Leyenda»', value: 'LEYENDA', unlock: L(20) },
  { id: 's-corona', part: 'sticker', name: 'Corona', value: '👑', unlock: G },
  { id: 'a-ninguno', part: 'accessory', name: 'Sin accesorio', value: '', unlock: L(1) },
  { id: 'a-aleron', part: 'accessory', name: 'Alerón', value: 'aleron', unlock: L(4) },
  { id: 'a-gafas', part: 'accessory', name: 'Gafas de piloto', value: 'gafas', unlock: T('perfect') },
  { id: 'a-antena', part: 'accessory', name: 'Antena', value: 'antena', unlock: L(6) },
  { id: 't-ninguna', part: 'trail', name: 'Sin estela', value: '', unlock: L(1) },
  { id: 't-humo', part: 'trail', name: 'Estela de humo', value: '#ADB5BD', unlock: L(2) },
  { id: 't-chispas', part: 'trail', name: 'Estela de chispas', value: '#FAB005', unlock: T('s10') },
  { id: 't-fuego', part: 'trail', name: 'Estela de fuego', value: '#F76707', unlock: G },
  { id: 't-arcoiris', part: 'trail', name: 'Estela arcoíris', value: 'arcoiris', unlock: L(10) },
  { id: 'u-ninguna', part: 'upgrade', name: 'Sin mejora', value: '', unlock: L(1) },
  { id: 'u-llantas', part: 'upgrade', name: 'Llantas deportivas', value: 'llantas', unlock: L(6), phase: 'car' },
  { id: 'u-faros', part: 'upgrade', name: 'Faros', value: 'faros', unlock: L(8), phase: 'car' },
  { id: 'u-escape', part: 'upgrade', name: 'Escape doble', value: 'escape', unlock: L(10), phase: 'car' },
  { id: 'u-dorsal', part: 'upgrade', name: 'Dorsal con tu nivel', value: 'dorsal', unlock: T('s10'), phase: 'car' },
  { id: 'u-aleron', part: 'upgrade', name: 'Alerón de carreras', value: 'aleron-f1', unlock: L(13), phase: 'f1' },
  { id: 'u-halo', part: 'upgrade', name: 'Halo', value: 'halo', unlock: L(15), phase: 'f1' },
  { id: 'u-lluvia', part: 'upgrade', name: 'Neumáticos de lluvia', value: 'lluvia', unlock: T('net150'), phase: 'f1' },
];

export const DEFAULT_AVATAR: AvatarConfig = {
  body: 'b-neutro', skin: 'k-clara', helmet: 'h-azul', car: 'c-azul', visor: 'v-clara', sticker: 's-ninguna', accessory: 'a-ninguno', trail: 't-ninguna', upgrade: 'u-ninguna',
};

export const pieceById = (id: string) => PIECES.find((p) => p.id === id);
export const pieceName = (id: string) => pieceById(id)?.name ?? id;
export const GOAL_PIECES = PIECES.filter((p) => 'goal' in p.unlock);

export function unlockedPieces(level: number, trophies: Set<string>, goalPieces: string[]): Set<string> {
  return new Set(PIECES.filter((p) => {
    const u = p.unlock;
    if ('level' in u) return level >= u.level;
    if ('trophy' in u) return trophies.has(u.trophy);
    return goalPieces.includes(p.id);
  }).map((p) => p.id));
}

export function pieceLabel(p: Piece): string {
  const u = p.unlock;
  if ('level' in u) return `Nivel ${u.level}`;
  if ('trophy' in u) return `Trofeo «${TROPHIES.find((t) => t.id === u.trophy)?.name ?? u.trophy}»`;
  return 'Premio de tu profesor/a';
}

/** Configuración válida: lo que no existe o no está desbloqueado vuelve a lo de por defecto. */
export function resolveAvatar(cfg: AvatarConfig | null, unlocked?: Set<string>): AvatarConfig {
  const out = { ...DEFAULT_AVATAR };
  if (!cfg) return out;
  for (const part of Object.keys(out) as Part[]) {
    const p = pieceById(cfg[part]);
    if (p && p.part === part && (!unlocked || unlocked.has(p.id))) out[part] = p.id;
  }
  return out;
}

/** Dificultad para ordenar: primero por nivel, luego los de trofeo y al final los premios del profesor. */
const rank = (p: Piece) => ('level' in p.unlock ? p.unlock.level : 'trophy' in p.unlock ? 1000 : 2000);

/** Piezas abiertas primero; las cerradas, de la más fácil a la más difícil. */
export function sortPieces(pieces: Piece[], unlocked: Set<string>): Piece[] {
  const open = pieces.filter((p) => unlocked.has(p.id));
  const closed = pieces.filter((p) => !unlocked.has(p.id)).sort((a, b) => rank(a) - rank(b));
  return [...open, ...closed];
}

const PART_ORDER: Part[] = ['body', 'skin', 'car', 'helmet', 'upgrade', 'sticker', 'accessory', 'visor', 'trail'];

/** Lo próximo que se abre por nivel: una fase nueva o, si no, la pieza más importante de ese nivel. */
export function nextUnlock(level: number): { text: string; level: number } | null {
  const phase = PHASES.find((p) => p.from > level);
  const pieces = PIECES.filter((p) => 'level' in p.unlock && p.unlock.level > level);
  const at = Math.min(phase?.from ?? Infinity, ...pieces.map((p) => ('level' in p.unlock ? p.unlock.level : Infinity)));
  if (at === Infinity) return null;
  if (phase && phase.from === at) return { text: `Siguiente: ${phase.name.toLowerCase()} en el nivel ${at}`, level: at };
  const piece = pieces.filter((p) => 'level' in p.unlock && p.unlock.level === at).sort((a, b) => PART_ORDER.indexOf(a.part) - PART_ORDER.indexOf(b.part))[0];
  return { text: `Siguiente: ${piece.name.charAt(0).toLowerCase()}${piece.name.slice(1)} en el nivel ${at}`, level: at };
}
