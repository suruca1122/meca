import type { PracticeResult } from '../data/practice';
import { formatDate } from '../lib/format';
import { formatPercent } from '../practice/StatsBar';
import { counts, DEFAULT_MIN_ACCURACY, isAnomalous, netPpm } from '../practice/quality';

type Props = {
  results: PracticeResult[]; minAccuracy?: number;
  /** Para el profesor: título de la tabla, texto sin prácticas y marcar en rojo las anómalas. */
  caption?: string; empty?: string; review?: boolean;
  /** Versión estrecha (ficha lateral): fecha sin año y columnas más cortas. */
  compact?: boolean;
};

export default function RecentResults({ results, minAccuracy = DEFAULT_MIN_ACCURACY, caption, empty, review = false, compact = false }: Props) {
  if (results.length === 0) return <p className="muted">{empty ?? 'Aún no has terminado ninguna práctica.'}</p>;
  return (
    <table className={compact ? 'table table-compact' : 'table'} aria-label={caption}>
      <thead><tr><th>Fecha</th><th>Ejercicio</th><th>PPM</th><th>{compact ? 'Netas' : 'PPM netas'}</th><th>Precisión</th></tr></thead>
      <tbody>
        {results.map((r) => (
          <tr key={r.id} className={review && isAnomalous(r) ? 'row-bad' : undefined}>
            <td>{compact ? formatDate(r.createdAt).slice(0, 5) : formatDate(r.createdAt)}</td>
            <td>{r.title}{review && isAnomalous(r) && <> <span className="tag bad" title="Muy rápida y con muchos errores">Revisar</span></>}</td>
            <td>{Math.round(r.ppm)}</td>
            <td>{netPpm(r)}</td>
            <td>{formatPercent(r.accuracy)}{!counts(r, minAccuracy) && <> <span className="tag bad">No cuenta</span></>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
