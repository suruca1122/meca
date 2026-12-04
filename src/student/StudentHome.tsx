import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { flushPending } from '../data/practice';
import { toSpanishError } from '../lib/errors';
import { currentLesson } from '../practice/progress';
import { weakKeys } from '../practice/reinforcement';
import { countable } from '../practice/quality';
import { LESSONS } from '../practice/lessons';
import AppShell from '../ui/AppShell';
import { useLiveActivity } from '../live/LiveProvider';
import { todayInMadrid } from '../lib/madrid';
import { motivationOf } from '../motivation/summary';
import { loadStudentContext, type StudentContext } from './context';
import GoalsCard from './GoalsCard';
import PilotCard from './PilotCard';
import RaceCard from './RaceCard';
import RankingCard from './RankingCard';
import StudentNav from './StudentNav';
import TrophiesCard from './TrophiesCard';
import ExamsCard from './ExamsCard';
import LessonMap from './LessonMap';
import RecentResults from './RecentResults';

type Props = { load?: () => Promise<StudentContext>; today?: string };

export default function StudentHome({ load = loadStudentContext, today = todayInMadrid() }: Props) {
  useLiveActivity({ kind: 'home' });
  const { profile } = useAuth();
  const [ctx, setCtx] = useState<StudentContext | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    flushPending()
      .catch(() => 0)
      .then(() => load())
      .then(setCtx)
      .catch((e) => setError(toSpanishError(e)));
  }, [load]);
  const m = useMemo(() => (ctx ? motivationOf(ctx, today) : null), [ctx, today]);
  // «Exámenes» del menú del alumno: al cargar, baja hasta la tarjeta.
  const { hash } = useLocation();
  const loaded = ctx !== null;
  useEffect(() => {
    if (loaded && hash === '#examenes') document.getElementById('examenes')?.scrollIntoView({ block: 'start' });
  }, [loaded, hash]);

  if (!ctx || !m) {
    return (
      <AppShell>
        <section className="card stack">
          <h1>Hola, {profile?.fullName}</h1>
          {error ? <p role="alert" className="error">{error}</p> : <p className="muted">Cargando…</p>}
        </section>
      </AppShell>
    );
  }

  const statuses = m.lessons;
  const current = currentLesson(statuses);
  const firstOpen = LESSONS[current - 1].exercises.findIndex((_, i) => !statuses[current - 1].passedExercises.includes(i + 1)) + 1 || 1;
  const weak = weakKeys(countable(ctx.results, ctx.settings.minAccuracy).slice(0, 30));
  const g = ctx.group;

  return (
    <AppShell>
      <StudentNav />
      <div className="home-hero">
        <PilotCard name={profile?.fullName ?? ''} group={g} avatar={ctx.avatar} m={m} />
        {g ? (
          <RaceCard evaluationName={ctx.evaluationName} race={m.race} config={ctx.gradeConfig} avatar={ctx.avatar}
            board={ctx.board} showCars={ctx.settings.showCars}
            next={`/alumno/leccion/${current}/${firstOpen}`} nextLabel={`Seguir practicando · Lección ${current}`} />
        ) : (
          <section className="card stack">
            <p className="muted">Todavía no estás en ningún grupo este curso. Habla con tu profesor.</p>
          </section>
        )}
      </div>

      {g && (
        <>
          <div className="home-grid">
            <GoalsCard goals={m.goals} />
            {ctx.settings.comparison !== 'none' && <RankingCard comparison={ctx.settings.comparison} board={ctx.board} />}
          </div>
          <TrophiesCard m={m} teacherTrophies={ctx.goals.filter((x) => x.rewardKind === 'trophy').length} />
          {ctx.exams.length > 0 && <div id="examenes"><ExamsCard exams={ctx.exams} /></div>}
          <section className="card stack" aria-labelledby="h-lecciones">
            <h2 id="h-lecciones">Lecciones</h2>
            <LessonMap statuses={statuses} />
          </section>

          <div className="home-grid">
            <section className="card stack" aria-labelledby="h-textos">
              <h2 id="h-textos">Textos de tu profesor/a</h2>
              {ctx.texts.length === 0 ? (
                <p className="muted">Tu profesor/a aún no ha subido textos.</p>
              ) : (
                <ul className="plain-list">
                  {ctx.texts.map((t) => <li key={t.id}><Link to={`/alumno/texto/${t.id}`}>{t.title}</Link></li>)}
                </ul>
              )}
            </section>

            <section className="card stack" aria-labelledby="h-refuerzo">
              <h2 id="h-refuerzo">Refuerzo</h2>
              {weak.length < 2 ? (
                <p className="muted">Aún no hay datos suficientes: practica unas lecciones.</p>
              ) : (
                <>
                  <p>{`Teclas que más fallas: ${weak.map((k) => `«${k}»`).join(' ')}`}</p>
                  <div><Link className="btn" to="/alumno/refuerzo">Practicar refuerzo</Link></div>
                </>
              )}
            </section>
          </div>

          <section className="card stack" aria-labelledby="h-ultimas">
            <h2 id="h-ultimas">Tus últimas prácticas</h2>
            <RecentResults results={ctx.results.slice(0, 5)} minAccuracy={ctx.settings.minAccuracy} />
          </section>
        </>
      )}
    </AppShell>
  );
}
