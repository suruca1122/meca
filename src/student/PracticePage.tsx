import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { savePractice, type NewPractice, type PracticeResult } from '../data/practice';
import { toSpanishError } from '../lib/errors';
import { LESSONS } from '../practice/lessons';
import { countable, counts } from '../practice/quality';
import { exerciseVerdict, lessonProgress, minAccuracyOf } from '../practice/progress';
import { lessonWeakKeys, resists } from '../practice/tips';
import { buildReinforcement, weakKeys } from '../practice/reinforcement';
import { achievementsOf, snapshotOf, type Achievement } from '../motivation/celebrate';
import { motivationOf } from '../motivation/summary';
import { todayInMadrid } from '../lib/madrid';
import Celebration from '../ui/Celebration';
import ResultPanel from '../practice/ResultPanel';
import TypingScreen from '../practice/TypingScreen';
import { useLive, useLiveActivity } from '../live/LiveProvider';
import type { LiveActivity } from '../live/types';
import type { FinishedPractice } from '../practice/useTyping';
import { WORDS } from '../practice/words';
import AppShell from '../ui/AppShell';
import { loadStudentContext, type StudentContext } from './context';
import LessonCongrats from './LessonCongrats';
import LessonTips from './LessonTips';

type Props = {
  mode: 'lesson' | 'text' | 'reinforcement';
  loadContext?: () => Promise<StudentContext>;
  save?: (p: NewPractice) => Promise<'saved' | 'pending'>;
};

type Exercise = { title: string; subtitle: string; text: string; base: Omit<NewPractice, keyof FinishedPractice | 'title'>; titleForSave: string };

export default function PracticePage({ mode, loadContext = loadStudentContext, save = savePractice }: Props) {
  const params = useParams();
  const [ctx, setCtx] = useState<StudentContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** `minPpm`: velocidad que pedía este intento; `stuck`: tras él, la lección se resiste. */
  const [done, setDone] = useState<{ r: FinishedPractice; status: 'saved' | 'pending' | 'failed'; passedNow: boolean; minPpm: number; stuck: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [seed] = useState(() => Date.now());

  useEffect(() => {
    loadContext().then(setCtx).catch((e) => setError(toSpanishError(e)));
  }, [loadContext]);

  const lessonNo = Number(params.lesson);
  const exerciseNo = Number(params.exercise);
  const rule = ctx ? ctx.passRule ?? ctx.settings.minAccuracy : 0.9;
  const progress = useMemo(() => (ctx ? lessonProgress(ctx.results, ctx.unlockedUpTo, ctx.passRule ?? ctx.settings.minAccuracy) : []), [ctx]);
  /** Lo que hace falta hoy para superar un ejercicio de lección. */
  const needPpm = typeof rule === 'number' ? 0 : rule.minPpm(new Date().toISOString());
  const needText = `Para superarlo: ${Math.round(minAccuracyOf(rule) * 100)} % de precisión${needPpm > 0 ? ` y ${needPpm} PPM` : ''}`;

  const problem = useMemo((): string | null => {
    if (!ctx) return null;
    if (mode === 'lesson') {
      const lesson = LESSONS[lessonNo - 1];
      if (!lesson || !lesson.exercises[exerciseNo - 1]) return 'Este ejercicio no existe.';
      if (progress[lessonNo - 1].state === 'locked') return 'Esta lección aún está cerrada.';
    }
    if (mode === 'text' && !ctx.texts.some((t) => t.id === params.textId)) return 'Este texto no está disponible.';
    if (mode === 'reinforcement' && weakKeys(countable(ctx.results, ctx.settings.minAccuracy).slice(0, 30)).length < 2) return 'Aún no hay datos suficientes: practica unas lecciones.';
    return null;
  }, [ctx, mode, lessonNo, exerciseNo, progress, params.textId]);

  const exercise = useMemo((): Exercise | null => {
    if (!ctx || problem) return null;
    if (mode === 'lesson') {
      const lesson = LESSONS[lessonNo - 1];
      const ex = lesson.exercises[exerciseNo - 1];
      return {
        title: ex.title, subtitle: `Lección ${lesson.number} · ${lesson.title} · Ejercicio ${exerciseNo} de ${lesson.exercises.length}`,
        text: ex.text, base: { source: 'lesson', lessonNumber: lesson.number, exerciseNumber: exerciseNo },
        titleForSave: `Lección ${lesson.number} · ${ex.title}`,
      };
    }
    if (mode === 'text') {
      const t = ctx.texts.find((x) => x.id === params.textId)!;
      return { title: t.title, subtitle: `Texto de ${t.ownerName || 'tu profesor/a'}`, text: t.body, base: { source: 'custom', customTextId: t.id }, titleForSave: t.title };
    }
    const keys = weakKeys(countable(ctx.results, ctx.settings.minAccuracy).slice(0, 30));
    return {
      title: `Refuerzo: ${keys.join(' ')}`, subtitle: 'Palabras con las teclas que más fallas',
      text: buildReinforcement(keys, WORDS, seed), base: { source: 'reinforcement' }, titleForSave: `Refuerzo: teclas ${keys.join(', ')}`,
    };
  }, [ctx, problem, mode, lessonNo, exerciseNo, params.textId, seed]);

  const live = useLive();
  const activity: LiveActivity = mode === 'lesson'
    ? { kind: 'lesson', lesson: lessonNo, exercise: exerciseNo, total: LESSONS[lessonNo - 1]?.exercises.length ?? 0 }
    : mode === 'text' ? { kind: 'text', title: exercise?.title ?? '' } : { kind: 'reinforcement' };
  useLiveActivity(activity);

  const [celebrate, setCelebrate] = useState<Achievement[]>([]);

  async function finish(r: FinishedPractice) {
    if (!exercise || !ctx) return;
    const p: NewPractice = { ...exercise.base, ...r, title: exercise.titleForSave };
    const acc = r.keystrokes ? (r.keystrokes - r.errors) / r.keystrokes : 0;
    const tell = (lessonPassed: boolean) => live.exerciseDone({
      title: exercise.titleForSave, ppm: r.durationMs > 0 ? Math.round((r.keystrokes * 60_000) / r.durationMs) : 0, errors: r.errors,
      passed: counts({ accuracy: acc }, ctx.settings.minAccuracy), ...(mode === 'lesson' ? { lesson: lessonNo, exercise: exerciseNo } : {}), ...(lessonPassed ? { lessonPassed } : {}),
    });
    try {
      const status = await save(p);
      const accuracy = (r.keystrokes - r.errors) / r.keystrokes;
      const saved: PracticeResult = {
        ...p, accuracy, id: `local-${Date.now()}`, studentId: '', createdAt: new Date().toISOString(),
        ppm: r.durationMs > 0 ? Math.round((r.keystrokes * 600_000) / r.durationMs) / 10 : 0,
      };
      const all = [...ctx.results, saved];
      const after = lessonProgress(all, ctx.unlockedUpTo, rule);
      const passedNow = mode === 'lesson' && progress[lessonNo - 1].state !== 'passed' && after[lessonNo - 1].state === 'passed';
      tell(passedNow);
      setDone({ r, status, passedNow, minPpm: exerciseVerdict(saved, rule).minPpm, stuck: mode === 'lesson' && resists(all, lessonNo, rule) });
      const day = todayInMadrid();
      setCelebrate(achievementsOf(snapshotOf(motivationOf(ctx, day)), snapshotOf(motivationOf({ ...ctx, results: [saved, ...ctx.results] }, day))));
      setCtx({ ...ctx, results: [saved, ...ctx.results] });
    } catch {
      // El servidor lo ha rechazado (no es un corte de red): se enseña el resultado igualmente.
      tell(false);
      setDone({ r, status: 'failed', passedNow: false, minPpm: 0, stuck: false });
    }
  }

  function next(): { to: string; label: string } | null {
    if (mode !== 'lesson') return null;
    const lesson = LESSONS[lessonNo - 1];
    if (exerciseNo < lesson.exercises.length) return { to: `/alumno/leccion/${lessonNo}/${exerciseNo + 1}`, label: 'Siguiente ejercicio' };
    if (lessonNo < 20 && progress[lessonNo]?.state !== 'locked') return { to: `/alumno/leccion/${lessonNo + 1}/1`, label: 'Siguiente lección' };
    return null;
  }

  const nextLink = next();
  return (
    <AppShell>
      {error && <p role="alert" className="error">{error}</p>}
      {!ctx && !error && <p className="loading">Cargando…</p>}
      {problem && (
        <section className="card stack">
          <p>{problem}</p>
          <Link to="/alumno">Volver al inicio</Link>
        </section>
      )}
      {exercise && !done && (
        <TypingScreen key={`${attempt}-${lessonNo}-${exerciseNo}-${params.textId}`} title={exercise.title} subtitle={exercise.subtitle} text={exercise.text} gradeConfig={ctx!.gradeConfig} onFinish={finish}
          onKey={() => live.key()} onProgress={(pr) => live.progress(pr)} note={mode === 'lesson' ? needText : undefined}
          actions={(
            <>
              <button type="button" className="btn" onClick={() => setAttempt((a) => a + 1)}>Reiniciar</button>
              <Link className="btn" to="/alumno">Salir de la práctica</Link>
            </>
          )} />
      )}
      {exercise && done && (
        <ResultPanel
          keystrokes={done.r.keystrokes} errors={done.r.errors} durationMs={done.r.durationMs} gradeConfig={ctx!.gradeConfig}
          minAccuracy={ctx!.settings.minAccuracy} lesson={mode === 'lesson'} minPpm={done.minPpm}
          message={
            <>
              {done.passedNow && <LessonCongrats lesson={lessonNo} results={ctx!.results} rule={rule} />}
              {done.status === 'pending' && <p className="error">Sin conexión: tu resultado se enviará en cuanto vuelva.</p>}
              {done.status === 'failed' && <p role="alert" className="error">No se ha podido guardar este resultado. Repite el ejercicio o avisa a tu profesor/a.</p>}
              {done.stuck && (
                <LessonTips lesson={lessonNo} weakKeys={lessonWeakKeys(ctx!.results, lessonNo)}
                  canReinforce={weakKeys(countable(ctx!.results, ctx!.settings.minAccuracy).slice(0, 30)).length >= 2} />
              )}
            </>
          }
        >
          <button type="button" className="btn" onClick={() => { setDone(null); setCelebrate([]); setAttempt((a) => a + 1); }}>Repetir</button>
          {nextLink && !(done.passedNow && nextLink.label === 'Siguiente lección') && (
            <Link className="btn btn-primary" to={nextLink.to} onClick={() => setDone(null)}>{nextLink.label}</Link>
          )}
          <Link className="btn" to="/alumno">Volver al inicio</Link>
        </ResultPanel>
      )}
      {celebrate.length > 0 && <Celebration achievements={celebrate} avatar={ctx?.avatar ?? null} onClose={() => setCelebrate([])} />}
    </AppShell>
  );
}
