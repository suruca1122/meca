import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { roundPhase, SAVE_MS } from '@shared/competition';
import type { KeyLog } from '@shared/exam';
import Countdown from '../competition/Countdown';
import { skewFrom, useServerNow } from '../competition/useServerClock';
import { joinRound, saveRound, type JoinedRound } from '../data/competitions';
import { toSpanishError } from '../lib/errors';
import type { KeyInput } from '../practice/engine';
import { formatTime } from '../practice/StatsBar';
import TypingScreen from '../practice/TypingScreen';
import AppShell from '../ui/AppShell';

type SaveResult = Awaited<ReturnType<typeof saveRound>>;
type Props = {
  join?: (roundId: string) => Promise<JoinedRound>;
  save?: (roundId: string, keyLog: KeyLog, leftWindow: number[]) => Promise<SaveResult>;
};

const pct = (a: number) => `${(a * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`;

/** Competición del alumnado: normas y espera, cuenta atrás con el reloj del servidor, carrera y resultado. */
export default function CompetitionPage({ join = joinRound, save = saveRound }: Props) {
  const { roundId = '' } = useParams();
  const [j, setJ] = useState<JoinedRound | null>(null);
  const [skew, setSkew] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SaveResult | null>(null);
  const now = useServerNow(skew);

  const refresh = useCallback(async () => {
    try {
      const sent = Date.now();
      const r = await join(roundId);
      setSkew(skewFrom(r.serverNow, sent, Date.now()));
      setJ(r);
      setError(null);
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, [join, roundId]);

  useEffect(() => { void refresh(); }, [refresh]);

  const phase = j ? roundPhase(j, now) : null;
  const submitted = !!j?.submitted || !!result?.submitted;
  // Se vuelve a preguntar mientras se espera la salida (por si se da o se anula) y, al acabar, hasta tener el puesto.
  const waiting = phase === 'ready' || phase === 'countdown' || (submitted && j?.position == null);
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => void refresh(), phase === 'ready' ? 5000 : phase === 'countdown' ? 2000 : 5000);
    return () => clearInterval(t);
  }, [waiting, phase, refresh]);

  // Lo recién entregado, o lo guardado si se vuelve a abrir la ronda más tarde.
  const mine = result ?? j?.mine ?? null;

  let body;
  if (!j) {
    body = <section className="card">{error ? <p role="alert" className="error">{error}</p> : <p className="loading">Cargando…</p>}</section>;
  } else if (submitted || (phase === 'finished' && !j.startsAt)) {
    body = (
      <section className="card stack" style={{ maxWidth: 560 }}>
        <h1>Tu resultado</h1>
        <p className="muted">{`${j.competitionName} · ${j.name}`}</p>
        {mine && (
          <dl className="stats-bar">
            <div><dt>PPM netas</dt><dd>{mine.netPpm}</dd></div>
            <div><dt>Pulsaciones</dt><dd>{mine.keystrokes}</dd></div>
            <div><dt>Errores</dt><dd>{mine.errors}</dd></div>
            <div><dt>Precisión</dt><dd>{pct(mine.accuracy)}</dd></div>
          </dl>
        )}
        <p className="result-position">{j.position != null ? `Has quedado en el puesto ${j.position}` : 'Calculando tu puesto…'}</p>
        <div><Link className="btn btn-primary" to="/alumno">Volver al inicio</Link></div>
      </section>
    );
  } else if (phase === 'ready' || phase === 'countdown') {
    body = (
      <section className="card stack" style={{ maxWidth: 640 }}>
        <h1>{j.competitionName}</h1>
        <p className="muted">{`${j.name} · ${j.durationS / 60} ${j.durationS === 60 ? 'minuto' : 'minutos'}. ${j.allowBackspace ? 'Se puede borrar.' : 'No se puede borrar lo escrito.'}`}</p>
        <ul>
          <li>Tienes un solo intento.</li>
          <li>No se puede copiar ni pegar.</li>
          <li>Si sales de esta ventana, quedará registrado.</li>
          <li>Gana quien consiga más PPM netas: cada error resta 5 pulsaciones.</li>
          <li>Al acabar el tiempo se entrega sola.</li>
        </ul>
        {phase === 'ready' ? <p className="screen-sub">Esperando la salida…</p> : <Countdown msLeft={Date.parse(j.startsAt!) - now} />}
      </section>
    );
  } else {
    body = <Race key={j.startsAt} j={j} skew={skew} now={now} roundId={roundId} save={save} onDone={setResult} />;
  }

  return <AppShell>{error && j && <p role="alert" className="error">{error}</p>}{body}</AppShell>;
}

function Race({ j, skew, now, roundId, save, onDone }: {
  j: JoinedRound; skew: number; now: number; roundId: string; save: NonNullable<Props['save']>; onDone: (r: SaveResult) => void;
}) {
  const origin = Date.parse(j.startsAt!);
  const end = Date.parse(j.endsAt!);
  const clock = useCallback(() => Date.now() + skew - origin, [skew, origin]);
  const [replay] = useState<KeyInput[]>(() => j.keyLog.map(([key, at]) => ({ key, at })));
  const log = useRef<KeyLog>([...j.keyLog]);
  const left = useRef<number[]>([...j.leftWindow]);
  const away = useRef(false);
  const done = useRef(false);
  const [problem, setProblem] = useState<string | null>(null);

  const send = useCallback(async () => {
    if (done.current) return;
    try {
      const r = await save(roundId, [...log.current], [...left.current]);
      setProblem(null);
      if (r.submitted) { done.current = true; onDone(r); }
    } catch (e) {
      setProblem(`${toSpanishError(e)}. Sigue escribiendo: se volverá a intentar.`);
    }
  }, [roundId, save, onDone]);

  useEffect(() => {
    const t = setInterval(() => void send(), SAVE_MS);
    return () => clearInterval(t);
  }, [send]);

  useEffect(() => {
    const leave = () => {
      if (away.current || done.current) return;
      away.current = true;
      left.current.push(Math.max(0, Math.round(clock())));
      void send();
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
  }, [clock, send]);

  const remaining = Math.max(0, end - now);
  const over = remaining === 0;
  useEffect(() => { if (over) void send(); }, [over, send]);

  function onKey(k: KeyInput) {
    if (Date.now() + skew >= end) return;
    const last = log.current.length ? log.current[log.current.length - 1][1] : 0;
    log.current.push([k.key, Math.max(last, Math.round(k.at))]);
  }

  return (
    <div className="stack">
      <div className="section-head">
        <p className={`exam-clock${remaining <= 30_000 ? ' error' : ''}`} aria-live="off">{over ? 'Entregando…' : `Quedan ${formatTime(remaining)}`}</p>
        <span className="muted">{`${j.competitionName} · ${j.name}`}</span>
      </div>
      {problem && <p role="alert" className="error">{problem}</p>}
      <TypingScreen title={j.name} subtitle="Competición" text={j.text ?? ''} allowBackspace={j.allowBackspace}
        showKeyboard={false} hideLiveGrade clock={clock} replay={replay} onKey={onKey} onFinish={() => {}} />
    </div>
  );
}
