import { Link } from 'react-router';
import type { Motivation } from '../motivation/summary';
import { TROPHIES } from '../motivation/trophies';
import TrophyBadge from './TrophyBadge';

export function trophyCount(m: Motivation, teacherTrophies: number): { got: number; total: number } {
  return { got: m.trophies.size + m.goalTrophies.length, total: TROPHIES.length + teacherTrophies };
}

/** Los trofeos conseguidos (hasta 6) y los 2 siguientes por conseguir (boceto 1). */
export default function TrophiesCard({ m, teacherTrophies }: { m: Motivation; teacherTrophies: number }) {
  const { got, total } = trophyCount(m, teacherTrophies);
  const earned = TROPHIES.filter((t) => m.trophies.has(t.id)).slice(-6);
  const next = TROPHIES.filter((t) => !m.trophies.has(t.id)).slice(0, 2);
  return (
    <section className="card stack" aria-labelledby="h-trofeos">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 id="h-trofeos">Trofeos</h2>
        <span className="muted small">{`${got} de ${total} conseguidos`}</span>
      </div>
      <div className="trophy-row">
        {m.goalTrophies.slice(-2).map((name) => <TrophyBadge key={`g-${name}`} name={name} description="Premio de tu profesor/a" icon="teacher" earned />)}
        {earned.map((t) => <TrophyBadge key={t.id} {...t} earned />)}
        {next.map((t) => <TrophyBadge key={t.id} {...t} earned={false} />)}
      </div>
      <Link to="/alumno/trofeos">Ver todos los trofeos</Link>
    </section>
  );
}
