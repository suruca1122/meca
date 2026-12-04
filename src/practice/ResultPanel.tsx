import type { ReactNode } from 'react';
import { formatGrade, gradeExercise, type GradeConfig } from '@shared/grade';
import { DEFAULT_MIN_ACCURACY, netPpm } from './quality';
import { formatPercent, formatTime } from './StatsBar';

type Props = {
  keystrokes: number; errors: number; durationMs: number; gradeConfig: GradeConfig; message?: ReactNode; children?: ReactNode;
  /** Precisión mínima del grupo y si es un ejercicio de lección (que se supera o no). */
  minAccuracy?: number; lesson?: boolean;
};

export default function ResultPanel({ keystrokes, errors, durationMs, gradeConfig, message, children, minAccuracy = DEFAULT_MIN_ACCURACY, lesson = false }: Props) {
  const ppm = Math.round((keystrokes * 60000) / durationMs * 10) / 10;
  const accuracy = (keystrokes - errors) / keystrokes;
  const g = gradeExercise(ppm, errors, gradeConfig);
  return (
    <section className="card stack result-panel" aria-labelledby="resultado">
      <h2 id="resultado">Resultado</h2>
      <dl className="stats-bar">
        <div><dt>PPM</dt><dd>{Math.round(ppm)}</dd></div>
        <div><dt>PPM netas</dt><dd>{netPpm({ keystrokes, errors, durationMs })}</dd></div>
        <div><dt>Precisión</dt><dd>{formatPercent(accuracy)}</dd></div>
        <div><dt>Errores</dt><dd>{errors}</dd></div>
        <div><dt>Tiempo</dt><dd>{formatTime(durationMs)}</dd></div>
        <div><dt>Nota estimada</dt><dd>{formatGrade(g.grade)}</dd></div>
      </dl>
      {accuracy < minAccuracy - 1e-9 && (
        <p className="error" role="status">
          {`Esta práctica no cuenta: no suma PPM, trofeos ni XP${lesson ? ' y no supera el ejercicio' : ''}. `}
          {`Tu precisión ha sido del ${Math.floor(accuracy * 100)} % y necesitas al menos un ${Math.round(minAccuracy * 100)} %. Escribe con calma: la velocidad llega sola.`}
        </p>
      )}
      <p className="small muted">PPM netas: cada error resta 5 pulsaciones. Combinan rapidez y precisión.</p>
      {message}
      <p className="small muted">La nota estimada es orientativa: solo cuentan los exámenes.</p>
      <div className="dialog-actions">{children}</div>
    </section>
  );
}
