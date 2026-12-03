import { keyFor, ROWS } from './keyboard';

/** Teclado español en pantalla, con un color por dedo y la siguiente tecla iluminada. */
export default function Keyboard({ next }: { next: string | undefined }) {
  const hint = next === undefined ? null : keyFor(next);
  const lit = new Set(hint?.keys ?? []);
  return (
    <div className="keyboard-wrap">
      <div className="keyboard" role="img" aria-label="Teclado español con la siguiente tecla iluminada">
        {ROWS.map((row, r) => (
          <div className="kb-row" key={r}>
            {row.map((k) => (
              <span
                key={k.key}
                className={`kb-key finger-${k.finger}${lit.has(k.key) ? ' lit' : ''}`}
                style={{ flexGrow: k.width ?? 1 }}
              >
                {k.label}
              </span>
            ))}
          </div>
        ))}
      </div>
      {hint && (
        <p className="kb-hint">
          {`Siguiente tecla: ${hint.keys.map((x) => (x === 'Mayús derecha' || x === 'Mayús izquierda' ? 'Mayús' : x)).join(' + ')} · usa el ${hint.fingerName}`}
        </p>
      )}
    </div>
  );
}
