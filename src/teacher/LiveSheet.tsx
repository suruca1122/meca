import { Link } from 'react-router';
import type { Person } from '../data/people';
import type { PracticeResult } from '../data/practice';
import type { LiveExercise, LiveStatus } from '../live/types';
import { formatDuration } from '../lib/format';
import Keyboard from '../practice/Keyboard';
import Dialog from '../ui/Dialog';
import { hourMinute, sessionSamples } from './liveView';
import { SessionChart } from './PpmChart';
import { sumKeyErrors } from './StudentAside';

type Props = {
  student: Person; status: LiveStatus | null; online: boolean; now: number; best: number | null;
  exercises: LiveExercise[]; savedToday: PracticeResult[]; onClose: () => void;
};

/** Ficha de la sesión de hoy de un alumno (boceto 4). */
export default function LiveSheet({ student, status, online, now, best, exercises, savedToday, onClose }: Props) {
  const s = online ? status : null;
  const ppm = s && s.ppm !== null && s.keystrokes > 0 ? Math.round(s.ppm) : null;
  return (
    <Dialog title={`Sesión de ${student.fullName}`} onClose={onClose}>
      <div className="stack live-sheet">
        <dl className="live-metrics">
          <div><dt>Tiempo de sesión</dt><dd>{s ? formatDuration(now - s.sessionStartedAt) : '—'}</dd></div>
          <div><dt>Escribiendo de verdad</dt><dd>{s ? formatDuration(s.activeMs) : '—'}</dd></div>
          <div><dt>PPM ahora</dt><dd>{ppm ?? '—'}{best !== null && <span className="muted small">{` (mejor: ${Math.round(best)})`}</span>}</dd></div>
          <div><dt>Precisión</dt><dd>{s && s.accuracy !== null && s.keystrokes > 0 ? `${Math.round(s.accuracy * 100)} %` : '—'}</dd></div>
          <div><dt>Ejercicios hoy</dt><dd>{exercises.length}</dd></div>
          <div><dt>Progreso del ejercicio</dt><dd>{s && s.activity.kind !== 'home' ? `${Math.round(s.progress * 100)} %` : '—'}</dd></div>
        </dl>
        <section className="stack" style={{ gap: 6 }}>
          <h3>PPM en esta sesión, minuto a minuto</h3>
          <SessionChart samples={sessionSamples(s, savedToday)} best={best} />
        </section>
        <section className="stack" style={{ gap: 6 }}>
          <h3 id="ej-hoy">Ejercicios de hoy</h3>
          {exercises.length === 0 ? <p className="muted">Todavía ninguno.</p> : (
            <ul className="plain-list" aria-labelledby="ej-hoy">
              {exercises.map((e, i) => (
                <li key={`${e.at}-${i}`}>{`${hourMinute(e.at)} · ${e.title} · ${e.ppm} PPM · ${e.errors} ${e.errors === 1 ? 'error' : 'errores'}${e.passed ? '' : ' · sin superar'}`}</li>
              ))}
            </ul>
          )}
        </section>
        <section className="stack" style={{ gap: 6 }}>
          <h3>Teclas que más falla hoy</h3>
          <Keyboard next={undefined} heat={sumKeyErrors(savedToday)} />
        </section>
        <div className="dialog-actions">
          <Link to={`/profesor/alumno/${student.id}`}>Ver ficha completa →</Link>
          <button type="button" className="btn btn-primary" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </Dialog>
  );
}
