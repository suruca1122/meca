import { useEffect, useMemo, useState } from 'react';
import { toSpanishError } from '../lib/errors';
import { todayInMadrid } from '../lib/madrid';
import { motivationOf } from '../motivation/summary';
import { TROPHIES } from '../motivation/trophies';
import AppShell from '../ui/AppShell';
import { loadStudentContext, type StudentContext } from './context';
import StudentNav from './StudentNav';
import { trophyCount } from './TrophiesCard';
import TrophyBadge from './TrophyBadge';

/** Todos los trofeos: los automáticos y los que pone el profesor como premio. */
export default function TrophiesPage({ load = loadStudentContext, today = todayInMadrid() }: { load?: () => Promise<StudentContext>; today?: string }) {
  const [ctx, setCtx] = useState<StudentContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { load().then(setCtx).catch((e) => setError(toSpanishError(e))); }, [load]);
  const m = useMemo(() => (ctx ? motivationOf(ctx, today) : null), [ctx, today]);
  const teacher = ctx?.goals.filter((g) => g.rewardKind === 'trophy') ?? [];
  return (
    <AppShell>
      <StudentNav />
      <section className="card stack">
        <h1>Trofeos</h1>
        {error && <p role="alert" className="error">{error}</p>}
        {!m ? <p className="muted">Cargando…</p> : (
          <>
            <p className="muted">{(({ got, total }) => `${got} de ${total} conseguidos`)(trophyCount(m, teacher.length))}</p>
            {teacher.length > 0 && (
              <>
                <h2>Premios de tu profesor/a</h2>
                <div className="trophy-grid">
                  {teacher.map((g) => {
                    const p = m.goals.find((x) => x.goal.id === g.id)!;
                    return <TrophyBadge key={g.id} name={g.rewardValue} description={g.title} icon="teacher" earned={p.done} />;
                  })}
                </div>
                <h2>Trofeos del programa</h2>
              </>
            )}
            <div className="trophy-grid">
              {TROPHIES.map((t) => <TrophyBadge key={t.id} {...t} earned={m.trophies.has(t.id)} />)}
            </div>
          </>
        )}
      </section>
    </AppShell>
  );
}
