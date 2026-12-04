export type ChartPoint = { label: string; ppm: number; errors: number };

const W = 320;
const PAD_L = 30;
const PAD_R = 34;

function Panel({ title, values, labels, top, height, target, kind }: {
  title: string; values: number[]; labels: string[]; top: number; height: number; target?: number; kind: 'ppm' | 'errors';
}) {
  const max = Math.max(1, ...values, target ?? 0) * 1.1;
  const x = (i: number) => (values.length === 1 ? (PAD_L + W - PAD_R) / 2 : PAD_L + (i * (W - PAD_L - PAD_R)) / (values.length - 1));
  const y = (v: number) => top + height - (v / max) * height;
  const path = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const last = values.length - 1;
  return (
    <g className={`chart-panel ${kind}`}>
      <text x={PAD_L} y={top - 6} className="chart-title">{title}</text>
      <line x1={PAD_L} x2={W - PAD_R} y1={top + height} y2={top + height} className="chart-axis" />
      <text x={PAD_L - 6} y={top + height} className="chart-tick" textAnchor="end">0</text>
      <text x={PAD_L - 6} y={top + 8} className="chart-tick" textAnchor="end">{Math.round(max)}</text>
      {target !== undefined && (
        <>
          <line x1={PAD_L} x2={W - PAD_R} y1={y(target)} y2={y(target)} className="chart-target" />
          <text x={W - PAD_R} y={y(target) - 4} className="chart-tick" textAnchor="end">{`Aprobado (${target} PPM)`}</text>
        </>
      )}
      <path d={path} className="chart-line" />
      {values.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={4} className="chart-dot">
          <title>{`${labels[i]}: ${v} ${kind === 'ppm' ? 'PPM' : v === 1 ? 'error' : 'errores'}`}</title>
        </circle>
      ))}
      <text x={x(last) + 7} y={y(values[last]) + 4} className="chart-value">{values[last]}</text>
    </g>
  );
}

/** Evolución de PPM y errores: dos paneles con el mismo eje de prácticas (nunca dos escalas en un panel). */
export default function PpmChart({ points, target }: { points: ChartPoint[]; target?: number }) {
  if (points.length === 0) return <p className="muted">Todavía no hay prácticas.</p>;
  const ppm = points.map((p) => Math.round(p.ppm));
  const errors = points.map((p) => p.errors);
  const label = `Evolución de ${points.length} ${points.length === 1 ? 'práctica' : 'prácticas'}: `
    + `PPM de ${Math.min(...ppm)} a ${Math.max(...ppm)}, errores de ${Math.min(...errors)} a ${Math.max(...errors)}`;
  return (
    <figure className="ppm-chart">
      <svg viewBox={`0 0 ${W} 210`} role="img" aria-label={label}>
        <Panel title="PPM" values={ppm} labels={points.map((p) => p.label)} top={18} height={100} target={target} kind="ppm" />
        <Panel title="Errores" values={errors} labels={points.map((p) => p.label)} top={146} height={50} kind="errors" />
      </svg>
      <table className="sr-only">
        <caption>Datos de la gráfica</caption>
        <thead><tr><th>Práctica</th><th>PPM</th><th>Errores</th></tr></thead>
        <tbody>{points.map((p, i) => <tr key={i}><td>{p.label}</td><td>{ppm[i]}</td><td>{p.errors}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
