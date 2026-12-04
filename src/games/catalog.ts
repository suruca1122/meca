import type { GameId } from '../data/games';

export type GameInfo = { id: GameId; name: string; description: string; minLesson: number };

/** Los cinco minijuegos (plan 6), en el orden en que se muestran. */
export const GAMES: GameInfo[] = [
  { id: 'letters', name: 'Letra a letra', description: 'Pulsa cada letra antes de que se acabe el tiempo.', minLesson: 1 },
  { id: 'rain', name: 'Lluvia de palabras', description: 'Escribe las palabras antes de que toquen el suelo.', minLesson: 1 },
  { id: 'defense', name: 'Defiende la base', description: 'Cada palabra acertada derriba a un invasor.', minLesson: 1 },
  { id: 'ghost', name: 'Duelo contra el fantasma', description: 'Gana a tu propio récord en una carrera.', minLesson: 1 },
  { id: 'office', name: 'La oficina', description: 'Escribe los documentos antes de que se amontonen.', minLesson: 8 },
];

export const gameInfo = (id: GameId): GameInfo => GAMES.find((g) => g.id === id)!;
