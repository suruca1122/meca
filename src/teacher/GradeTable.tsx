/** Borrador editable de una tabla de nota: textos tal como los escribe el profesor. */
export type GradeDraft = { minPpm: string[]; allowedErrors: string[] };

/** Tarjetas 1–10 con «Pulsaciones/min» y «Errores sin restar» (boceto 5). */
export default function GradeTable({ draft, current, onChange }: {
  draft: GradeDraft; current: number | null; onChange: (d: GradeDraft) => void;
}) {
  const set = (key: keyof GradeDraft, i: number, v: string) => onChange({ ...draft, [key]: draft[key].map((x, j) => (j === i ? v : x)) });
  return (
    <div className="grade-cards">
      {draft.minPpm.map((_, i) => {
        const n = i + 1;
        return (
          <div key={n} className={`grade-card${n >= 5 ? ' pass' : ''}${current === n ? ' current' : ''}`}>
            <div className="grade-num">{n}</div>
            <label className="small muted" htmlFor={`ppm-${n}`}>Pulsaciones/min</label>
            <input id={`ppm-${n}`} aria-label={`Pulsaciones/min de la nota ${n}`} inputMode="numeric" value={draft.minPpm[i]}
              onChange={(e) => set('minPpm', i, e.target.value)} />
            <label className="small muted" htmlFor={`err-${n}`}>Errores sin restar</label>
            <input id={`err-${n}`} aria-label={`Errores sin restar de la nota ${n}`} inputMode="numeric" value={draft.allowedErrors[i]}
              onChange={(e) => set('allowedErrors', i, e.target.value)} />
          </div>
        );
      })}
    </div>
  );
}
