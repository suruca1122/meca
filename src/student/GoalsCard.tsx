import type { GoalProgress } from '../motivation/goals';
import { rewardLabel } from '../motivation/goals';
import { pieceName } from '../motivation/avatar';

/** Objetivos del profesor con su barra de progreso (boceto 1). */
export default function GoalsCard({ goals }: { goals: GoalProgress[] }) {
  return (
    <section className="card stack" aria-labelledby="h-objetivos">
      <h2 id="h-objetivos">Objetivos de tu profesor/a</h2>
      {goals.length === 0 ? <p className="muted">Tu profesor/a todavía no ha puesto objetivos.</p> : (
        <ul className="plain-list stack goals">
          {goals.map((p) => (
            <li key={p.goal.id} className={p.done ? 'done' : p.expired ? 'expired' : ''}>
              <div className="row small" style={{ justifyContent: 'space-between' }}>
                <strong>{p.goal.title}</strong>
                <span>{p.done ? '¡Conseguido!' : p.expired ? 'No conseguido' : p.label}</span>
              </div>
              <div className="goal-bar" role="progressbar" aria-label={p.goal.title} aria-valuemin={0} aria-valuemax={p.target} aria-valuenow={Math.min(p.value, p.target)}>
                <span style={{ width: `${Math.min(100, Math.round((p.value / p.target) * 100))}%` }} />
              </div>
              <div className="muted small">{`${p.done || p.expired ? `${p.label} · ` : ''}${rewardLabel(p.goal, pieceName)}`}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
