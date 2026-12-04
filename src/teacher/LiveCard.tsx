import { formatGrade, gradeExercise, type GradeConfig } from '@shared/grade';
import type { Person } from '../data/people';
import { CARD_LABELS, type CardState, type LiveAlert } from '../live/alerts';
import type { LiveExercise, LiveStatus } from '../live/types';
import { formatDuration } from '../lib/format';
import { activityText } from './liveView';
import { lastSeenLabel } from './stats';

const TONE: Record<CardState, string> = { typing: 'ok', exam: 'warn', game: 'ok', paused: '', offline: 'bad' };

type Props = {
  student: Person; status: LiveStatus | null; state: CardState; now: number; best: number | null;
  config: GradeConfig; exercises: LiveExercise[]; alerts: LiveAlert[]; onOpen: () => void;
};

/** Tarjeta de un alumno en «En clase ahora» (boceto 4). */
export default function LiveCard({ student, status, state, now, best, config, exercises, alerts, onOpen }: Props) {
  const live = state !== 'offline' && status;
  const ppm = live && status.ppm !== null && status.keystrokes > 0 ? Math.round(status.ppm) : null;
  const trend = ppm === null || best === null ? '' : ppm > best ? '▲' : ppm < best * 0.9 ? '▼' : '';
  const trendText = trend === '▲' ? 'por encima de su mejor marca' : trend === '▼' ? 'claramente por debajo de su mejor marca' : '';
  const n = exercises.length;
  return (
    <article className={`card stack live-card ${state}`} aria-label={student.fullName}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h3>{student.fullName}</h3>
        <span className={`tag ${TONE[state]}`}>{CARD_LABELS[state]}</span>
      </div>
      {live ? (
        <>
          <p className="small">{activityText(status.activity)}</p>
          {status.activity.kind !== 'home' && (
            <div className="live-progress" role="progressbar" aria-label="Progreso del ejercicio"
              aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(status.progress * 100)}>
              <span style={{ width: `${Math.round(status.progress * 100)}%` }} />
            </div>
          )}
          <dl className="live-metrics">
            <div><dt>PPM ahora</dt><dd>{ppm === null ? '—' : `${ppm} PPM`}{trend && <span className={`trend ${trend === '▲' ? 'up' : 'down'}`} title={trendText}> {trend}<span className="sr-only"> {trendText}</span></span>}</dd></div>
            <div><dt>Precisión</dt><dd>{live.accuracy === null || status.keystrokes === 0 ? '—' : `${Math.round(live.accuracy * 100)} %`}</dd></div>
            <div><dt>Nota estimada</dt><dd>{ppm === null ? '—' : formatGrade(gradeExercise(ppm, status.errors, config).grade)}</dd></div>
          </dl>
          <p className="muted small">{`${formatDuration(now - status.sessionStartedAt)} conectado · ${formatDuration(status.activeMs)} escribiendo · ${n} ${n === 1 ? 'ejercicio' : 'ejercicios'} hoy`}</p>
        </>
      ) : (
        <p className="muted small">{`Últ. conexión: ${lastSeenLabel(student.lastSeenAt ?? null, now)} · ${n} ${n === 1 ? 'ejercicio' : 'ejercicios'} hoy`}</p>
      )}
      {alerts.length > 0 && (
        <ul className="plain-list live-alerts">
          {alerts.map((a) => <li key={a.text} className={a.tone === 'good' ? 'ok' : a.tone === 'bad' ? 'error alert-bad' : 'error'}>{a.tone === 'good' ? '★ ' : '⚠ '}{a.text}</li>)}
        </ul>
      )}
      <button type="button" className="btn" onClick={onOpen}>Ver sesión</button>
    </article>
  );
}
