import { keyFor, ROWS } from './keyboard';

const MODIFIERS = new Set(['Mayús izquierda', 'Mayús derecha', 'AltGr']);

/** Fallos por tecla física a partir de los fallos por carácter (la «Ñ» y la «ñ» van a la misma tecla). */
export function heatByKey(errorsByChar: Record<string, number>): Map<string, number> {
  const out = new Map<string, number>();
  for (const [char, n] of Object.entries(errorsByChar)) {
    const key = keyFor(char).keys.filter((k) => !MODIFIERS.has(k)).pop();
    if (key) out.set(key, (out.get(key) ?? 0) + n);
  }
  return out;
}

/**
 * Teclado español en pantalla, con un color por dedo y la siguiente tecla iluminada.
 * Con `heat` es un mapa de calor de fallos: más intenso cuantos más fallos, con las cinco peores en la etiqueta.
 */
export default function Keyboard({ next, heat }: { next: string | undefined; heat?: Record<string, number> }) {
  const hint = next === undefined ? null : keyFor(next);
  const lit = new Set(hint?.keys ?? []);
  const counts = heat ? heatByKey(heat) : null;
  const max = counts ? Math.max(0, ...counts.values()) : 0;
  const labelOf = (key: string) => (ROWS.flat().find((k) => k.key === key)?.label ?? key).toUpperCase();
  const worst = counts ? [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5) : [];
  const label = counts
    ? (worst.length ? `Teclas que más falla: ${worst.map(([k, n]) => `${labelOf(k)} (${n})`).join(', ')}` : 'Sin fallos registrados')
    : 'Teclado español con la siguiente tecla iluminada';
  return (
    <div className={`keyboard-wrap${counts ? ' heat' : ''}`}>
      <div className="keyboard" role="img" aria-label={label}>
        {ROWS.map((row, r) => (
          <div className="kb-row" key={r}>
            {row.map((k) => (
              <span
                key={k.key}
                className={counts ? `kb-key${counts.get(k.key) ? ' hot' : ''}` : `kb-key finger-${k.finger}${lit.has(k.key) ? ' lit' : ''}`}
                style={{
                  flexGrow: k.width ?? 1,
                  ...(counts?.get(k.key) ? { background: `color-mix(in srgb, var(--err) ${Math.round(15 + 70 * counts.get(k.key)! / max)}%, var(--surface2))` } : {}),
                }}
              >
                {k.label}
              </span>
            ))}
          </div>
        ))}
      </div>
      {counts && worst.length > 0 && <p className="kb-hint">{worst.map(([k, n]) => `${labelOf(k)} · ${n}`).join('   ')}</p>}
      {hint && (
        <p className="kb-hint">
          {`Siguiente tecla: ${hint.keys.map((x) => (x === 'Mayús derecha' || x === 'Mayús izquierda' ? 'Mayús' : x)).join(' + ')} · usa el ${hint.fingerName}`}
        </p>
      )}
    </div>
  );
}
