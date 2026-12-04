// Catálogo del avatar de piloto (plan 5, decisión 8). Lo cosmético se comprueba solo en el navegador.
import type { AvatarConfig } from '../data/motivation';
import { TROPHIES } from './trophies';

export type Part = keyof AvatarConfig;
export type Unlock = { level: number } | { trophy: string } | { goal: true };
export type Piece = { id: string; part: Part; name: string; value: string; unlock: Unlock };

const L = (level: number): Unlock => ({ level });
const T = (trophy: string): Unlock => ({ trophy });
const G: Unlock = { goal: true };

export const PART_LABELS: Record<Part, string> = {
  helmet: 'Casco', car: 'Coche', visor: 'Visera', sticker: 'Pegatina', accessory: 'Accesorio', trail: 'Estela',
};

export const PIECES: Piece[] = [
  { id: 'h-azul', part: 'helmet', name: 'Casco azul', value: '#3B5BDB', unlock: L(1) },
  { id: 'h-rojo', part: 'helmet', name: 'Casco rojo', value: '#E03131', unlock: L(1) },
  { id: 'h-verde', part: 'helmet', name: 'Casco verde', value: '#2F9E44', unlock: L(2) },
  { id: 'h-naranja', part: 'helmet', name: 'Casco naranja', value: '#F08C00', unlock: L(3) },
  { id: 'h-morado', part: 'helmet', name: 'Casco morado', value: '#7048E8', unlock: L(4) },
  { id: 'h-negro', part: 'helmet', name: 'Casco negro', value: '#212529', unlock: L(6) },
  { id: 'h-blanco', part: 'helmet', name: 'Casco blanco', value: '#F1F3F5', unlock: L(8) },
  { id: 'h-dorado', part: 'helmet', name: 'Casco dorado', value: '#E8B10C', unlock: L(12) },
  { id: 'c-azul', part: 'car', name: 'Coche azul', value: '#3B5BDB', unlock: L(1) },
  { id: 'c-rojo', part: 'car', name: 'Coche rojo', value: '#E03131', unlock: L(1) },
  { id: 'c-verde', part: 'car', name: 'Coche verde', value: '#2F9E44', unlock: L(2) },
  { id: 'c-amarillo', part: 'car', name: 'Coche naranja', value: '#F76707', unlock: L(3) }, // antes amarillo; se guarda el mismo id
  { id: 'c-turquesa', part: 'car', name: 'Coche turquesa', value: '#12B886', unlock: L(5) },
  { id: 'c-negro', part: 'car', name: 'Coche negro', value: '#212529', unlock: L(7) },
  { id: 'c-plata', part: 'car', name: 'Coche plateado', value: '#ADB5BD', unlock: L(9) },
  { id: 'c-dorado', part: 'car', name: 'Coche dorado', value: '#E8B10C', unlock: L(12) },
  { id: 'v-clara', part: 'visor', name: 'Visera clara', value: '#D0EBFF', unlock: L(1) },
  { id: 'v-oscura', part: 'visor', name: 'Visera oscura', value: '#343A40', unlock: L(2) },
  { id: 'v-espejo', part: 'visor', name: 'Visera de espejo', value: '#FFD43B', unlock: T('p150') },
  { id: 's-ninguna', part: 'sticker', name: 'Sin pegatina', value: '', unlock: L(1) },
  { id: 's-rayo', part: 'sticker', name: 'Pegatina de rayo', value: '⚡', unlock: T('p100') },
  { id: 's-estrella', part: 'sticker', name: 'Pegatina de estrella', value: '★', unlock: L(3) },
  { id: 's-siete', part: 'sticker', name: 'Pegatina del 7', value: '7', unlock: L(5) },
  { id: 's-llama', part: 'sticker', name: 'Pegatina de llama', value: '🔥', unlock: T('s5') },
  { id: 's-bandera', part: 'sticker', name: 'Pegatina de bandera', value: '🏁', unlock: T('l3') },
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
];

export const DEFAULT_AVATAR: AvatarConfig = {
  helmet: 'h-azul', car: 'c-azul', visor: 'v-clara', sticker: 's-ninguna', accessory: 'a-ninguno', trail: 't-ninguna',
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
