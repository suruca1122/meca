import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toSpanishError } from '../lib/errors';
import { useLiveActivity } from '../live/LiveProvider';
import { GAMES } from '../games/catalog';
import { bestScores } from '../motivation/gamesXp';
import { lessonProgress } from '../practice/progress';
import AppShell from '../ui/AppShell';
import { loadStudentContext, type StudentContext } from './context';
import StudentNav from './StudentNav';

/** Los cinco minijuegos con el récord propio y el top del grupo. */
export default function GamesPage({ load = loadStudentContext }: { load?: () => Promise<StudentContext> }) {
  useLiveActivity({ kind: 'home' });
  const [ctx, setCtx] = useState<StudentContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { load().then(setCtx).catch((e) => setError(toSpanishError(e))); }, [load]);
  const lessons = useMemo(() => (ctx ? lessonProgress(ctx.results, ctx.unlockedUpTo, ctx.passRule ?? ctx.settings.minAccuracy) : []), [ctx]);
  const best = useMemo(() => (ctx ? bestScores(ctx.games) : {}), [ctx]);

  return (
    <AppShell>
      <StudentNav />
      {error && <p role="alert" className="error">{error}</p>}
      {!ctx && !error && <p className="loading">Cargando…</p>}
      {ctx && (
        <section className="stack">
          <h1>Juegos</h1>
          <p className="small">Juega con las teclas que ya has aprendido. Ganas XP y trofeos; no cuentan para la nota.</p>
          <div className="games-grid">
            {GAMES.map((g) => {
              const open = lessons[g.minLesson - 1]?.state !== 'locked';
              const top = ctx.settings.comparison === 'none' ? [] : ctx.gameBoard.filter((r) => r.game === g.id);
              return (
                <article key={g.id} aria-label={g.name} className={`card stack game-card game-card-${g.id}`}>
                  <h2>{g.name}</h2>
                  <p className="small">{g.description}</p>
                  <p>{best[g.id] !== undefined ? `Tu récord: ${best[g.id]}` : 'Aún no has jugado'}</p>
                  {top.length > 0 && (
                    <ol className="game-top small">
                      {top.map((r) => (
                        <li key={r.studentId} className={r.isMe ? 'me' : undefined}>
                          <span>{r.isMe ? `${r.shortName} (tú)` : r.shortName}</span> <strong>{r.best}</strong>
                        </li>
                      ))}
                    </ol>
                  )}
                  {open
                    ? <Link className="btn btn-primary" to={`/alumno/juegos/${g.id}`} aria-label={`Jugar a ${g.name}`}>Jugar</Link>
                    : <p className="small locked">Se abre con la lección {g.minLesson}</p>}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </AppShell>
  );
}
