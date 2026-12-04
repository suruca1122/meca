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
