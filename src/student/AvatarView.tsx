import type { AvatarConfig } from '../data/motivation';
import { pieceById, resolveAvatar } from '../motivation/avatar';

const val = (id: string) => pieceById(id)?.value ?? '';

export function avatarLabel(cfg: AvatarConfig): string {
  const c = resolveAvatar(cfg);
  return `Avatar: ${Object.values(c).map((id) => (pieceById(id)?.name ?? '').toLowerCase()).join(', ')}`;
}

function Trail({ id, x, y }: { id: string; x: number; y: number }) {
  const v = val(id);
  if (!v) return null;
  const colors = v === 'arcoiris' ? ['#E03131', '#F08C00', '#FAB005', '#2F9E44', '#3B5BDB'] : [v, v, v];
  return (
    <g className="avatar-trail" opacity={0.8}>
      {colors.map((c, i) => <rect key={i} x={x - 26 + i * 2} y={y + i * (10 / colors.length)} width={24 - i * 4} height={10 / colors.length + 0.5} rx={2} fill={c} />)}
    </g>
  );
}

/** Coche visto de lado, con estela y accesorio. Cabe en 64×32. */
export function CarShape({ config, x = 0, y = 0 }: { config: AvatarConfig; x?: number; y?: number }) {
  const c = resolveAvatar(config);
  const body = val(c.car);
  return (
    <g transform={`translate(${x},${y})`}>
      <Trail id={c.trail} x={10} y={14} />
      {val(c.accessory) === 'aleron' && <rect x={8} y={6} width={10} height={4} rx={1} fill="#495057" />}
      {val(c.accessory) === 'antena' && <line x1={40} y1={10} x2={46} y2={0} stroke="#495057" strokeWidth={2} />}
      <path d="M8 22 L14 12 L28 10 L40 10 L50 16 L60 18 L60 24 L8 24 Z" fill={body} stroke="rgba(0,0,0,.35)" strokeWidth={1} />
      <path d="M28 12 L38 12 L45 16 L28 16 Z" fill={val(c.visor)} />
      <circle cx={18} cy={25} r={5} fill="#212529" stroke="#ADB5BD" strokeWidth={1.5} /><circle cx={50} cy={25} r={5} fill="#212529" stroke="#ADB5BD" strokeWidth={1.5} />
    </g>
  );
}

/** Casco del piloto, de frente. Cabe en 64×64. */
export function HelmetShape({ config }: { config: AvatarConfig }) {
  const c = resolveAvatar(config);
  const sticker = val(c.sticker);
  return (
    <g>
      <path d="M8 40 C8 18 22 6 34 6 C48 6 58 18 58 34 L58 50 L14 54 C10 52 8 46 8 40 Z" fill={val(c.helmet)} stroke="rgba(0,0,0,.35)" strokeWidth={1.5} />
      <path d="M20 26 L56 26 L56 40 L24 40 C20 40 18 36 18 32 Z" fill={val(c.visor)} stroke="rgba(0,0,0,.3)" />
      <rect x={14} y={44} width={40} height={4} rx={2} fill="#F08C00" />
      {val(c.accessory) === 'gafas' && <rect x={22} y={16} width={26} height={7} rx={3} fill="#343A40" />}
      {sticker && <text x={34} y={18} fontSize={11} textAnchor="middle" dominantBaseline="middle" fill="#fff">{sticker}</text>}
    </g>
  );
}

/** Avatar completo (casco y coche) o solo el casco, para los huecos redondos. */
export default function AvatarView({ config, size = 96, helmetOnly = false }: { config: AvatarConfig | null; size?: number; helmetOnly?: boolean }) {
  const c = resolveAvatar(config);
  if (helmetOnly) {
    return (
      <svg className="avatar" width={size} height={size} viewBox="0 0 64 60" role="img" aria-label={avatarLabel(c)}>
        <HelmetShape config={c} />
      </svg>
    );
  }
  return (
    <svg className="avatar" width={size} height={size * 1.25} viewBox="0 0 64 80" role="img" aria-label={avatarLabel(c)}>
      <HelmetShape config={c} />
      <g transform="translate(0,48) scale(1)"><CarShape config={c} y={0} /></g>
    </svg>
  );
}
