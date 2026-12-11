import type { BoardRider } from '../data/competitions';
import { DEFAULT_AVATAR } from '../motivation/avatar';
import { VehicleShape } from '../student/AvatarView';

export type PlacedRider = BoardRider & { position: number };

/** Hasta 12 participantes, un carril cada uno; con más, carriles para los 10 primeros y lista para el resto. */
export const LANES_ALL = 12;
export const LANES_TOP = 10;

export function Car({ rider, size = 72 }: { rider: BoardRider; size?: number }) {
  return (
    <svg viewBox="0 0 64 36" width={size} height={(size * 36) / 64} aria-hidden="true" className="lane-car-svg">
      <VehicleShape config={{ ...DEFAULT_AVATAR, ...(rider.avatar ?? {}) }} level={12} />
    </svg>
  );
}

/** Pista con coches de fórmula uno que avanzan según las PPM netas; los adelantamientos se animan con CSS. */
export default function Track({ riders }: { riders: PlacedRider[] }) {
  const lanes = riders.length <= LANES_ALL ? riders : riders.slice(0, LANES_TOP);
  const rest = riders.length <= LANES_ALL ? [] : riders.slice(LANES_TOP);
  const top = Math.max(100, ...riders.map((r) => r.netPpm));
  const byKey = [...lanes].sort((a, b) => a.key - b.key);
  return (
    <div className="screen-track">
      <ol className="lanes" style={{ height: `calc(var(--lane-h) * ${lanes.length})` }}>
        {byKey.map((r) => {
          const slot = lanes.indexOf(r);
          return (
            <li key={r.key} className={`lane${r.status === 'absent' ? ' absent' : ''}`}
              aria-label={`Carril ${r.position}: ${r.shortName}, ${r.centre}, ${r.netPpm} PPM netas`}
              style={{ transform: `translateY(calc(var(--lane-h) * ${slot}))` }}>
              <span className="lane-pos">{r.position}</span>
              <span className="lane-who"><strong>{r.shortName}</strong><span className="lane-centre">{r.centre}</span></span>
              <span className="lane-road">
                <span className="lane-car" style={{ left: `calc((100% - 80px) * ${Math.min(1, r.netPpm / top)})` }}><Car rider={r} /></span>
                <span className="lane-finish" aria-hidden="true" />
              </span>
              <span className="lane-ppm">{r.status === 'absent' ? 'sin conectar' : <><strong>{r.netPpm}</strong><small> PPM netas</small></>}</span>
            </li>
          );
        })}
      </ol>
      {rest.length > 0 && (
        <ol className="screen-rest" start={LANES_TOP + 1}>
          {rest.map((r) => (
            <li key={r.key} aria-label={`Puesto ${r.position}: ${r.shortName}`} className={r.status === 'absent' ? 'absent' : undefined}>
              <span className="rest-pos">{`${r.position}.`}</span> {r.shortName} <span className="lane-centre">{r.centre}</span>
              <strong className="rest-ppm">{r.status === 'absent' ? 'sin conectar' : r.netPpm}</strong>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
