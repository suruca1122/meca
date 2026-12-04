import type { RainState } from './rain';

/** Pantalla de «Lluvia de palabras»: carteles que caen sobre la pista. */
export default function RainView({ s }: { s: RainState }) {
  return (
    <div className="rain-game">
      <div className="game-hud row">
        <span>Puntos: <strong>{s.score}</strong></span>
        <span aria-label={`Vidas: ${s.lives}`}>{'♥'.repeat(s.lives)}{'♡'.repeat(Math.max(0, 3 - s.lives))}</span>
      </div>
      <div className="rain-sky">
        {s.drops.map((d) => {
          const hit = d.id === s.target ? s.typed.length : 0;
          return (
            <span key={d.id} className={`rain-drop${hit ? ' target' : ''}`} style={{ left: `${(d.x ?? 0.4) * 100}%`, top: `calc(38px + ${d.y} * (100% - 38px))` }}>
              <b>{d.word.slice(0, hit)}</b>{d.word.slice(hit)}
            </span>
          );
        })}
      </div>
      <div className="rain-ground" aria-hidden="true" />
      <p className="game-typed small">Escribes: <strong>{s.typed || '…'}</strong></p>
    </div>
  );
}
