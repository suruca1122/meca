import type { PracticeResult } from '../data/practice';
import { formatDate } from '../lib/format';
import { formatPercent } from '../practice/StatsBar';
import { counts, DEFAULT_MIN_ACCURACY, netPpm } from '../practice/quality';

export default function RecentResults({ results, minAccuracy = DEFAULT_MIN_ACCURACY }: { results: PracticeResult[]; minAccuracy?: number }) {
  if (results.length === 0) return <p className="muted">Aún no has terminado ninguna práctica.</p>;
  return (
    <table className="table">
      <thead><tr><th>Fecha</th><th>Ejercicio</th><th>PPM</th><th>PPM netas</th><th>Precisión</th></tr></thead>
      <tbody>
        {results.map((r) => (
          <tr key={r.id}>
            <td>{formatDate(r.createdAt)}</td>
            <td>{r.title}</td>
            <td>{Math.round(r.ppm)}</td>
            <td>{netPpm(r)}</td>
            <td>{formatPercent(r.accuracy)}{!counts(r, minAccuracy) && <> <span className="tag bad">No cuenta</span></>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
