import { OFFICE_MAX_TRAY, type OfficeState } from './office';

/** Pantalla de «La oficina»: la bandeja con los papeles apilados; se escribe el de arriba. */
export default function OfficeView({ s }: { s: OfficeState }) {
  const [first, ...rest] = s.tray;
  return (
    <div className="office-game">
      <div className="game-hud row">
        <span>Puntos: <strong>{s.score}</strong></span>
        <span>Documentos hechos: <strong>{s.done}</strong></span>
        <span className={s.tray.length >= OFFICE_MAX_TRAY - 1 ? 'error' : undefined}>En la bandeja: <strong>{s.tray.length} / {OFFICE_MAX_TRAY}</strong></span>
      </div>
      <div className="office-desk">
        {first && (
          <div className="office-doc current">
            <span className="small">Escribe:</span>
            <p><b>{first.slice(0, s.pos)}</b><u>{first[s.pos]}</u>{first.slice(s.pos + 1)}</p>
          </div>
        )}
        <ol className="office-tray" aria-label="Bandeja">
          {rest.map((d, i) => <li key={`${i}-${d}`} className="office-doc">{d}</li>)}
        </ol>
      </div>
    </div>
  );
}
