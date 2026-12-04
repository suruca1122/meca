/** Un minijuego es un reductor puro: se prueba sin pantalla y lo mueve `GameShell`. */
export type GameModel<S> = {
  start(seed: number): S;
  tick(s: S, dtMs: number): S;
  key(s: S, ch: string): S;
  over(s: S): boolean;
  score(s: S): number;
  level(s: S): number;
  accuracy(s: S): number;
};

const LANES = [0.12, 0.31, 0.5, 0.69, 0.88];
/** Posición horizontal en uno de cinco carriles, siempre distinto del de la anterior. */
export function nextLane(prevX: number | undefined, r: number): number {
  const prev = prevX === undefined ? -1 : LANES.indexOf(prevX);
  const i = prev < 0 ? Math.floor(r * LANES.length) : (prev + 1 + Math.floor(r * (LANES.length - 1))) % LANES.length;
  return LANES[i];
}
