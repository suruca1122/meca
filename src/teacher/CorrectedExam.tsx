/** Examen corregido: lo escrito, con cada carácter que no coincide con el texto marcado como error. */
export default function CorrectedExam({ typed, text }: { typed: string; text: string }) {
  return (
    <div className="stack">
      <h3>Lo que escribió</h3>
      {typed ? (
        <p className="typing-text corrected">
          {[...typed].map((c, i) => (
            <span key={i} className={c === text[i] ? 'ok' : 'error'}>{c === '\n' ? '↵\n' : c}</span>
          ))}
        </p>
      ) : <p className="muted">No escribió nada.</p>}
      <h3>Texto del examen</h3>
      <p className="typing-text original">{text}</p>
    </div>
  );
}
