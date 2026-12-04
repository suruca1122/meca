import { formatGrade, gradeExercise, type GradeConfig } from '@shared/grade';
import { NET_ERROR_COST } from './quality';

export function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function formatPercent(x: number): string {
  return `${Math.round(x * 100)} %`;
}

type Props = { ppm: number; accuracy: number; errors: number; elapsedMs: number; started: boolean; gradeConfig?: GradeConfig };

/** Medidas en directo: PPM, precisión, errores (con los que aún no restan), tiempo y nota estimada. */
export default function StatsBar({ ppm, accuracy, errors, elapsedMs, started, gradeConfig }: Props) {
  const g = gradeConfig ? gradeExercise(ppm, errors, gradeConfig) : null;
  const errorsNote = !g || !gradeConfig ? null
    : g.excess === 0
      ? `${errors} de ${g.allowed} sin restar (los del ${g.step})`
      : `${g.excess} de más: restan ${formatGrade(g.excess * gradeConfig.penalty)}`;
  return (
    <dl className="stats-bar">
      <div><dt>PPM ahora</dt><dd>{Math.round(ppm)}</dd></div>
      <div><dt>PPM netas</dt><dd>{elapsedMs < 1000 ? 0 : Math.max(0, Math.round(ppm - (NET_ERROR_COST * errors * 60_000) / elapsedMs))}</dd></div>
      <div><dt>Precisión</dt><dd>{formatPercent(accuracy)}</dd></div>
      <div><dt>{errors === 1 ? 'error' : 'errores'}</dt><dd>{errors}</dd>{errorsNote && <dd className="small muted">{errorsNote}</dd>}</div>
      <div><dt>Tiempo</dt><dd>{formatTime(elapsedMs)}</dd></div>
      {g && <div><dt>Nota estimada</dt><dd>{started ? formatGrade(g.grade) : '–'}</dd></div>}
    </dl>
  );
}
