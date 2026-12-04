import type { BoardRow, Comparison } from '../data/motivation';

const fmt = (v: number, mode: Comparison) => {
  const n = Math.round(v);
  return mode === 'improvement' ? `${n >= 0 ? '+' : '−'}${Math.abs(n)} PPM` : `${n} PPM`;
};

/** Ranking de mejora semanal o de PPM, según lo que decida el profesor (boceto 1). */
export default function RankingCard({ comparison, board }: { comparison: Exclude<Comparison, 'none'>; board: BoardRow[] }) {
  const ranked = board.filter((r) => r.rankingValue !== null).sort((a, b) => b.rankingValue! - a.rankingValue!);
  const top = ranked.slice(0, 5);
  const myPos = ranked.findIndex((r) => r.isMe);
  const shown = myPos >= 5 ? [...top.map((r, i) => [r, i] as const), [ranked[myPos], myPos] as const] : top.map((r, i) => [r, i] as const);
  const improvement = comparison === 'improvement';
  return (
    <section className="card stack" aria-labelledby="h-ranking">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 id="h-ranking">{improvement ? 'Ranking de mejora' : 'Ranking de PPM'}</h2>
        <span className="muted small">{improvement ? 'Esta semana' : 'Esta evaluación'}</span>
      </div>
      {shown.length === 0 ? (
        <p className="muted">{improvement ? 'Todavía no hay mejoras esta semana. ¡Practica para estrenar el ranking!' : 'Todavía nadie ha practicado esta evaluación.'}</p>
      ) : (
        <ol className="ranking">
          {shown.map(([r, i]) => (
            <li key={r.studentId} className={r.isMe ? 'me' : ''}>
              <span className="ranking-pos">{i + 1}</span>
              <span className="ranking-name">{r.isMe ? `${r.shortName} (tú)` : r.shortName}</span>
              <strong className={improvement && r.rankingValue! > 0 ? 'ranking-up' : ''}>{fmt(r.rankingValue!, comparison)}</strong>
            </li>
          ))}
        </ol>
      )}
      {improvement && <p className="muted small">Se ordena por cuánto has mejorado tus PPM, no por quién es más rápido.</p>}
    </section>
  );
}
