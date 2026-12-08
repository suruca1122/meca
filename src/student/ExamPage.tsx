import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { formatGrade } from '@shared/grade';
import type { KeyLog } from '@shared/exam';
import { listMyExams, startExam, submitExam, type Exam, type StartedExam, type SubmitResult } from '../data/exams';
import { toSpanishError } from '../lib/errors';
import type { KeyInput } from '../practice/engine';
import { formatTime } from '../practice/StatsBar';
import TypingScreen from '../practice/TypingScreen';
import { clockSkew, useExamClock } from '../practice/useExamClock';
import AppShell from '../ui/AppShell';
import { useLive, useLiveActivity } from '../live/LiveProvider';
import Dialog from '../ui/Dialog';

const AUTOSAVE_MS = 15_000;

async function defaultLoad(examId: string): Promise<Exam | null> {
  return (await listMyExams()).find((m) => m.exam.id === examId)?.exam ?? null;
}

type Props = {
  load?: (examId: string) => Promise<Exam | null>;
  start?: (examId: string) => Promise<StartedExam>;
  submit?: (attemptId: string, keyLog: KeyLog, leftWindow: number[], final: boolean) => Promise<SubmitResult>;
};

const minutes = (s: number) => {
  const m = Math.round(s / 60);
  return `${m} ${m === 1 ? 'minuto' : 'minutos'}`;
};

/** Examen del alumno (apartado 5.4): normas, escritura con el reloj del servidor, guardado automático y entrega. */
export default function ExamPage({ load = defaultLoad, start = startExam, submit = submitExam }: Props) {
  const { examId = '' } = useParams();
  const [exam, setExam] = useState<Exam | null | undefined>(undefined);
  const [running, setRunning] = useState<StartedExam | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load(examId).then(setExam).catch((e) => setError(toSpanishError(e)));
  }, [examId, load]);

  async function begin() {
    setBusy(true);
    setError(null);
    try {
      setRunning(await start(examId));
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <AppShell>
        <LiveHome />
        <section className="card stack" style={{ maxWidth: 560 }}>
          <h1>Examen entregado</h1>
          {result.gradeVisible ? (
            <dl className="stats-bar">
              <div><dt>PPM</dt><dd>{Math.round(result.ppm ?? 0)}</dd></div>
              <div><dt>Errores</dt><dd>{result.errors ?? 0}</dd></div>
              <div><dt>Nota</dt><dd>{result.grade == null ? '–' : formatGrade(result.grade)}</dd></div>
            </dl>
          ) : <p>Tu profesor/a te dirá la nota.</p>}
          <div><Link className="btn btn-primary" to="/alumno">Volver al inicio</Link></div>
        </section>
      </AppShell>
    );
  }

  if (running) return <AppShell><Running s={running} submit={submit} onDone={setResult} /></AppShell>;

  return (
    <AppShell>
      <section className="card stack" style={{ maxWidth: 560 }}>
        {exam === undefined && !error && <p className="loading">Cargando…</p>}
        {exam === null && <p role="alert" className="error">Ese examen no existe o no es de tu grupo.</p>}
        {exam && (
          <>
            <h1>{exam.title}</h1>
            <p>{`Tiempo máximo: ${minutes(exam.timeLimitS)}. ${exam.allowBackspace ? 'Se puede borrar.' : 'No se puede borrar lo escrito.'}`}</p>
            <ul>
              <li>Tienes un solo intento.</li>
              <li>No se puede copiar ni pegar.</li>
              <li>Si sales de esta ventana, tu profesor/a lo verá.</li>
            </ul>
            <p className="muted small">El tiempo empieza a contar al pulsar «Empezar».</p>
          </>
        )}
        {error && <p role="alert" className="error">{error}</p>}
        <div className="row" style={{ gap: 8 }}>
          <Link className="btn" to="/alumno">Volver</Link>
          {exam && <button type="button" className="btn btn-primary" disabled={busy} onClick={begin}>Empezar</button>}
        </div>
      </section>
    </AppShell>
  );
}

function LiveHome() {
  useLiveActivity({ kind: 'home' });
  return null;
}

function Running({ s, submit, onDone }: { s: StartedExam; submit: NonNullable<Props['submit']>; onDone: (r: SubmitResult) => void }) {
  const remaining = useExamClock(s.deadline, s.serverNow);
  const [skew] = useState(() => clockSkew(s.serverNow));
  const origin = Date.parse(s.startedAt);
  /** ms desde el inicio del intento, en el reloj del servidor. */
  const clock = useCallback(() => Date.now() + skew - origin, [skew, origin]);
  const log = useRef<KeyLog>([...s.keyLog]);
  const left = useRef<number[]>([...s.leftWindow]);
  const away = useRef(false);
  const finished = useRef(false);
  const [replay] = useState<KeyInput[]>(() => s.keyLog.map(([key, at]) => ({ key, at })));
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [leftCount, setLeftCount] = useState(s.leftWindow.length);
  const live = useLive();
  useLiveActivity({ kind: 'exam', title: s.title, remainingS: remaining, leftWindow: leftCount });

  const save = useCallback(async (final: boolean) => {
    if (finished.current) return;
    if (final) { finished.current = true; setSending(true); setError(null); }
    try {
      const r = await submit(s.attemptId, [...log.current], [...left.current], final);
      if (r.submitted) { finished.current = true; onDone(r); }
    } catch (e) {
      if (final) {
        finished.current = false;
        setError(`${toSpanishError(e)}. Comprueba la conexión y vuelve a entregar.`);
      }
    } finally {
      if (final) setSending(false);
    }
  }, [s.attemptId, submit, onDone]);

  useEffect(() => {
    const t = setInterval(() => void save(false), AUTOSAVE_MS);
    return () => clearInterval(t);
  }, [save]);

  useEffect(() => {
    const leave = () => {
      if (away.current || finished.current) return;
      away.current = true;
      left.current.push(Math.max(0, Math.round(clock())));
      setLeftCount(left.current.length);
      void save(false);
    };
    const back = () => { away.current = false; };
    const vis = () => (document.visibilityState === 'hidden' ? leave() : back());
    window.addEventListener('blur', leave);
    window.addEventListener('focus', back);
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.removeEventListener('blur', leave);
      window.removeEventListener('focus', back);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [clock, save]);

  useEffect(() => {
    if (remaining === 0) void save(true);
  }, [remaining, save]);

  function onKey(k: KeyInput) {
    const last = log.current.length ? log.current[log.current.length - 1][1] : 0;
    log.current.push([k.key, Math.max(last, Math.round(k.at))]);
    live.key();
  }

  return (
    <div className="stack">
      <div className="section-head">
        <p className={`exam-clock${remaining <= 30 ? ' error' : ''}`} aria-live="off">{`Te quedan ${formatTime(remaining * 1000)}`}</p>
        <button type="button" className="btn btn-primary" disabled={sending} onClick={() => setConfirming(true)}>Entregar</button>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <TypingScreen title={s.title} subtitle="Examen" text={s.text} allowBackspace={s.allowBackspace}
        showKeyboard={false} hideLiveGrade clock={clock} replay={replay} onKey={onKey} onProgress={(p) => live.progress(p)} onFinish={() => void save(true)} />
      {confirming && (
        <Dialog title="¿Entregar el examen?" onClose={() => setConfirming(false)}>
          <p>Después no podrás seguir escribiendo.</p>
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setConfirming(false)}>Seguir escribiendo</button>
            <button type="button" className="btn btn-primary" onClick={() => { setConfirming(false); void save(true); }}>Sí, entregar</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
