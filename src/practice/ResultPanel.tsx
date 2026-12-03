import type { ReactNode } from 'react';
import { formatGrade, gradeExercise, type GradeConfig } from '@shared/grade';
import { PASS_ACCURACY } from './lessons';
import { formatPercent, formatTime } from './StatsBar';

type Props = { keystrokes: number; errors: number; durationMs: number; gradeConfig: GradeConfig; message?: ReactNode; children?: ReactNode };

export default function ResultPanel({ keystrokes, errors, durationMs, gradeConfig, message, children }: Props) {
  const ppm = Math.round((keystrokes * 60000) / durationMs * 10) / 10;
  const accuracy = (keystrokes - errors) / keystrokes;
  const g = gradeExercise(ppm, errors, gradeConfig);
  return (
    <section className="card stack result-panel" aria-labelledby="resultado">
      <h2 id="resultado">Resultado</h2>
      <dl className="stats-bar">
        <div><dt>PPM</dt><dd>{Math.round(ppm)}</dd></div>
        <div><dt>Precisión</dt><dd>{formatPercent(accuracy)}</dd></div>
        <div><dt>Errores</dt><dd>{errors}</dd></div>
        <div><dt>Tiempo</dt><dd>{formatTime(durationMs)}</dd></div>
        <div><dt>Nota estimada</dt><dd>{formatGrade(g.grade)}</dd></div>
      </dl>
      {accuracy < PASS_ACCURACY && <p className="error">Necesitas un 90 % de precisión para superar este ejercicio.</p>}
      {message}
      <p className="small muted">La nota estimada es orientativa: solo cuentan los exámenes.</p>
      <div className="dialog-actions">{children}</div>
    </section>
  );
}
