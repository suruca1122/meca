import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getGroup, type Group } from '../data/groups';
import { deleteGoal, getGroupSettings, listGoals, type Goal, type GroupSettings } from '../data/motivation';
import { listStudents, type Person } from '../data/people';
import { getGroupUnlock, listResultsOfStudents, listUnlocks, type PracticeResult } from '../data/practice';
import { toSpanishError } from '../lib/errors';
import { formatDate } from '../lib/format';
import { todayInMadrid } from '../lib/madrid';
import { pieceName } from '../motivation/avatar';
import { listEvaluations, type EvaluationConfig } from '../data/grading';
import { goalProgress, rewardLabel } from '../motivation/goals';
import { groupRule } from '../practice/passRule';
import { effectiveUnlock } from '../practice/progress';
import AppShell from '../ui/AppShell';
import Dialog from '../ui/Dialog';
import GoalDialog from './GoalDialog';

export type GoalsData = {
  group: Group; goals: Goal[]; students: Person[]; results: PracticeResult[];
  unlocks: Record<string, number>; groupUnlock: number;
  /** Ajustes del grupo (precisión mínima). Sin ellos, los de por defecto. */
  settings?: GroupSettings;
  /** Evaluaciones del grupo (velocidad mínima de cada práctica). */
  evaluations?: EvaluationConfig[];
};

export async function loadGoals(groupId: string): Promise<GoalsData> {
  const [group, goals, students] = await Promise.all([getGroup(groupId), listGoals(groupId), listStudents(groupId)]);
  if (!group) throw new Error('Ese grupo no existe o no es tuyo');
  const ids = students.filter((s) => s.active).map((s) => s.id);
  const [results, unlocks, groupUnlock, settings, evaluations] = await Promise.all([
    listResultsOfStudents(ids), listUnlocks(ids), getGroupUnlock(groupId), getGroupSettings(groupId), listEvaluations(groupId),
  ]);
  return { group, goals, students: students.filter((s) => s.active), results, unlocks, groupUnlock, settings, evaluations };
}

const KIND = { minutes: 'Practicar', ppm: 'Velocidad', lessons: 'Lecciones' } as const;

type Props = { load?: (groupId: string) => Promise<GoalsData>; remove?: (id: string) => Promise<void>; today?: string };

/** «Objetivos y premios» del grupo: crear, editar, borrar y ver quién los ha conseguido. */
export default function GoalsPage({ load = loadGoals, remove = deleteGoal, today = todayInMadrid() }: Props) {
  const { groupId = '' } = useParams();
  const [data, setData] = useState<GoalsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Goal | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Goal | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const reload = useCallback(() => load(groupId).then(setData, (e) => setError(toSpanishError(e))), [groupId, load]);
  useEffect(() => { void reload(); }, [reload]);

  async function onDelete() {
    if (!deleting) return;
    try {
      await remove(deleting.id);
      setDeleting(null);
      await reload();
    } catch (e) {
      setError(toSpanishError(e));
    }
  }

  return (
    <AppShell>
      {error && <p role="alert" className="error">{error}</p>}
      {!data ? (!error && <p className="loading">Cargando…</p>) : (
        <div className="stack" style={{ gap: 20 }}>
          <div className="section-head">
            <div>
              <Link to={`/profesor/${data.group.id}`} className="small">{`← ${data.group.name}`}</Link>
              <h1 style={{ marginTop: 4 }}>Objetivos y premios</h1>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>+ Nuevo objetivo</button>
          </div>
          <p className="muted">El alumnado ve sus objetivos en su inicio. Al cumplirlos reciben el premio: XP, un trofeo o una pieza para su avatar. No cuenta para la nota.</p>
          {data.goals.length === 0 ? <section className="card"><p className="muted">Todavía no hay objetivos. Crea el primero con «+ Nuevo objetivo».</p></section> : data.goals.map((g) => {
            const rows = data.students.map((s) => ({
              s, p: goalProgress(g, data.results.filter((r) => r.studentId === s.id), effectiveUnlock(data.unlocks[s.id] ?? 1, data.groupUnlock), today, groupRule(data.settings, data.evaluations, data.group.level)),
            }));
            const done = rows.filter((r) => r.p.done).length;
            return (
              <article key={g.id} className="card stack" aria-label={g.title}>
                <div className="section-head">
                  <div>
                    <h2>{g.title}</h2>
                    <div className="muted small">{`${KIND[g.kind]} · del ${formatDate(g.startsOn)} al ${formatDate(g.dueOn)} · ${rewardLabel(g, pieceName)}`}</div>
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <button type="button" className="btn" onClick={() => setEditing(g)}>Editar</button>
                    <button type="button" className="btn" onClick={() => setDeleting(g)}>Borrar</button>
                  </div>
                </div>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{`Lo han conseguido: ${done} / ${rows.length}`}</strong>
                  <button type="button" className="btn-link" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)}>
                    {open === g.id ? 'Ocultar estudiantes' : 'Ver estudiantes'}
                  </button>
                </div>
                {open === g.id && (
                  <table>
                    <thead><tr><th>Estudiante</th><th>Progreso</th></tr></thead>
                    <tbody>
                      {rows.map(({ s, p }) => (
                        <tr key={s.id}><td>{s.fullName}</td><td>{p.done ? '¡Conseguido!' : p.expired ? `No conseguido · ${p.label}` : p.label}</td></tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </article>
            );
          })}
        </div>
      )}
      {editing && data && (
        <GoalDialog groupId={data.group.id} goal={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)} onDone={() => { setEditing(null); void reload(); }} />
      )}
      {deleting && (
        <Dialog title="Borrar objetivo" onClose={() => setDeleting(null)}>
          <p>{`¿Borrar el objetivo «${deleting.title}»? El alumnado dejará de verlo.`}</p>
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setDeleting(null)}>Cancelar</button>
            <button type="button" className="btn btn-danger" onClick={onDelete}>Sí, borrar</button>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}
