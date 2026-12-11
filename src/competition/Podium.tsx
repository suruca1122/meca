import { Car, type PlacedRider } from './Track';

/** Podio con los tres primeros y, debajo, la clasificación completa. */
export default function Podium({ rows, title }: { rows: PlacedRider[]; title: string }) {
  const three = rows.slice(0, 3);
  const order = [three[1], three[0], three[2]].filter(Boolean);
  return (
    <section className="screen-podium stack">
      <h2 className="screen-title">{title}</h2>
      <ol className="podium" aria-label="Podio">
        {order.map((r) => (
          <li key={r.key} className={`podium-step p${r.position}`}>
            <Car rider={r} size={150} />
            <strong className="podium-name">{r.shortName}</strong>
            <span className="lane-centre">{r.centre}</span>
            <span className="podium-ppm">{`${r.netPpm} PPM netas`}</span>
            <span className="podium-block">{r.position}</span>
          </li>
        ))}
      </ol>
      {rows.length > 3 && (
        <ol className="screen-rest" start={4}>
          {rows.slice(3).map((r) => (
            <li key={r.key}><span className="rest-pos">{`${r.position}.`}</span> {r.shortName} <span className="lane-centre">{r.centre}</span>
              <strong className="rest-ppm">{r.netPpm}</strong></li>
          ))}
        </ol>
      )}
    </section>
  );
}
