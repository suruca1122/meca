import type { DefenseState } from './defense';

function Invader() {
  return (
    <svg viewBox="0 0 32 24" width="34" height="26" aria-hidden="true" className="invader-shape">
      <rect x="6" y="4" width="20" height="14" rx="4" />
      <rect x="2" y="9" width="4" height="6" rx="1" /><rect x="26" y="9" width="4" height="6" rx="1" />
      <rect x="9" y="18" width="4" height="5" rx="1" /><rect x="19" y="18" width="4" height="5" rx="1" />
      <circle cx="12" cy="11" r="2.4" className="eye" /><circle cx="20" cy="11" r="2.4" className="eye" />
    </svg>
  );
}

/** Pantalla de «Defiende la base»: invasores que bajan hacia la base con sus escudos. */
export default function DefenseView({ s }: { s: DefenseState }) {
  return (
    <div className="defense-game">
      <div className="game-hud row">
        <span>Oleada <strong>{s.wave}</strong></span>
        <span>Puntos: <strong>{s.score}</strong></span>
        <span aria-label={`Escudos: ${s.shields}`}>{'🛡'.repeat(s.shields)}</span>
      </div>
      <div className="defense-sky">
        {s.invaders.map((i) => {
          const hit = i.id === s.target ? s.typed.length : 0;
          return (
            <div key={i.id} className={`invader${hit ? ' target' : ''}`} style={{ left: `${i.x * 100}%`, top: `calc(58px + ${i.y} * (100% - 58px))` }}>
              <Invader />
              <span><b>{i.word.slice(0, hit)}</b>{i.word.slice(hit)}</span>
            </div>
          );
        })}
      </div>
      <div className={`defense-base shields-${s.shields}`} aria-hidden="true"><span>BASE</span></div>
      <p className="game-typed small">Escribes: <strong>{s.typed || '…'}</strong></p>
    </div>
  );
}
