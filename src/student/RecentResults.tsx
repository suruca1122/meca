import type { PracticeResult } from '../data/practice';
import { formatDate } from '../lib/format';
import { formatPercent } from '../practice/StatsBar';

export default function RecentResults({ results }: { results: PracticeResult[] }) {
  if (results.length === 0) return <p className="muted">Aún no has terminado ninguna práctica.</p>;
  return (
    <table className="table">
      <thead><tr><th>Fecha</th><th>Ejercicio</th><th>PPM</th><th>Precisión</th></tr></thead>
      <tbody>
        {results.map((r) => (
          <tr key={r.id}>
            <td>{formatDate(r.createdAt)}</td>
            <td>{r.title}</td>
            <td>{Math.round(r.ppm)}</td>
            <td>{formatPercent(r.accuracy)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
