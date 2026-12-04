import type { LettersState } from './letters';

/** Pantalla de «Letra a letra»: la letra grande, barra de tiempo e intentos. */
export default function LettersView({ s }: { s: LettersState }) {
  const lives = Math.max(0, 3 - s.misses);
  return (
    <div className="letters-game">
      <div className="game-hud row">
        <span>Puntos: <strong>{s.hits}</strong></span>
        <span aria-label={`Intentos: ${lives}`}>{'●'.repeat(lives)}{'○'.repeat(3 - lives)}</span>
      </div>
      <div className="letters-big" aria-live="polite">{s.current === ' ' ? '␣' : s.current}</div>
      <div className="game-timer" aria-hidden="true"><span style={{ width: `${Math.max(0, (s.left / s.limit) * 100)}%` }} /></div>
    </div>
  );
}
