import type { AvatarConfig } from '../data/motivation';
import { PHASES, phaseOf, pieceById, resolveAvatar, type Phase } from '../motivation/avatar';

const val = (id: string) => pieceById(id)?.value ?? '';
const SKIN = '#F1C27D';
const DARK = '#212529';

export function avatarLabel(cfg: AvatarConfig, level = 1): string {
  const c = resolveAvatar(cfg);
  const phase = PHASES.find((p) => p.id === phaseOf(level))!.name.toLowerCase();
  return `Avatar: ${phase}, ${Object.values(c).map((id) => (pieceById(id)?.name ?? '').toLowerCase()).join(', ')}`;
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

/** Pegatina: emoji o número tal cual; las de texto («CAMPEÓN»…) con la letra ajustada al hueco. */
function Sticker({ value, x, y, width }: { value: string; x: number; y: number; width: number }) {
  if (!value) return null;
  const text = value.length > 2;
  const size = text ? Math.min(7, (width / value.length) * 1.7) : 11;
  return <text x={x} y={y} fontSize={size} fontWeight={text ? 800 : 400} textAnchor="middle" dominantBaseline="middle" fill="#fff"
    stroke={text ? 'rgba(0,0,0,.45)' : undefined} strokeWidth={text ? 0.6 : undefined} paintOrder="stroke">{value}</text>;
}

function Wheel({ cx, cy, r, rim }: { cx: number; cy: number; r: number; rim?: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={DARK} stroke="#ADB5BD" strokeWidth={1.5} />
      {rim && <circle cx={cx} cy={cy} r={r * 0.5} fill={rim} />}
    </g>
  );
}

/** Peatón corriendo, de lado (64×32): camiseta del color elegido y gorra del color del casco. */
function Walker({ c }: { c: AvatarConfig }) {
  const shirt = val(c.car);
  return (
    <g className="vehicle-walker">
      <Trail id={c.trail} x={22} y={20} />
      <circle cx={34} cy={6} r={4.5} fill={SKIN} />
      <path d="M29.5 5 C30 1 38 1 38.5 5 L41 5.5 L29.5 5.5 Z" fill={val(c.helmet)} />
      <path d="M30 11 L38 11 L39 21 L29 21 Z" fill={shirt} stroke="rgba(0,0,0,.3)" />
      <path d="M30 13 L24 18 M38 13 L44 10" stroke={shirt} strokeWidth={3} strokeLinecap="round" />
      <path d="M31 21 L26 30 M37 21 L42 30" stroke="#343A40" strokeWidth={3.2} strokeLinecap="round" />
      <path d="M23 30 L28 30 M41 30 L46 30" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
    </g>
  );
}

/** Cuerpo del peatón bajo la cabeza grande (avatar completo, 64×80): camiseta del color elegido. */
function WalkerBody({ c }: { c: AvatarConfig }) {
  const shirt = val(c.car);
  return (
    <g className="walker-body">
      <Trail id={c.trail} x={22} y={66} />
      <path d="M20 66 C20 56 46 56 46 66 L45 70 L21 70 Z" fill={shirt} stroke="rgba(0,0,0,.3)" />
      <path d="M21 60 L13 68 M45 60 L53 68" stroke={shirt} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M27 70 L25 78 M39 70 L41 78" stroke="#343A40" strokeWidth={5} strokeLinecap="round" />
      <path d="M21 79 L28 79 M38 79 L45 79" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
    </g>
  );
}

/** Coche utilitario, de lado (64×32). */
function CityCar({ c, level }: { c: AvatarConfig; level: number }) {
  const up = val(c.upgrade);
  const mine = pieceById(c.upgrade)?.phase === 'car';
  return (
    <g className="vehicle-car">
      <Trail id={c.trail} x={10} y={14} />
      {val(c.accessory) === 'aleron' && <rect x={5} y={6} width={9} height={3} rx={1} fill="#495057" />}
      {val(c.accessory) === 'antena' && <line x1={38} y1={7} x2={44} y2={-2} stroke="#495057" strokeWidth={2} />}
      {mine && up === 'escape' && <g className="upgrade-escape"><rect x={0} y={20} width={7} height={2} rx={1} fill="#868E96" /><rect x={0} y={23} width={7} height={2} rx={1} fill="#868E96" /></g>}
      <path d="M6 24 L6 16 L14 15 L21 7 L42 7 L50 15 L58 17 L58 24 Z" fill={val(c.car)} stroke="rgba(0,0,0,.35)" strokeWidth={1} />
      <path d="M23 9 L31 9 L31 15 L17 15 Z M33 9 L41 9 L47 15 L33 15 Z" fill={val(c.visor)} />
      {mine && up === 'faros' && <g className="upgrade-faros"><ellipse cx={57} cy={19} rx={2} ry={1.6} fill="#FFE066" /><path d="M59 18 L64 16 L64 22 L59 20 Z" fill="#FFE066" opacity={0.5} /></g>}
      {mine && up === 'dorsal' && (
        <g className="upgrade-dorsal">
          <circle cx={32} cy={19.5} r={4} fill="#fff" stroke={DARK} strokeWidth={0.6} />
          <text x={32} y={20} fontSize={5} fontWeight={800} textAnchor="middle" dominantBaseline="middle" fill={DARK}>{level}</text>
        </g>
      )}
      <Wheel cx={16} cy={25} r={5} rim={mine && up === 'llantas' ? '#FAB005' : undefined} />
      <Wheel cx={48} cy={25} r={5} rim={mine && up === 'llantas' ? '#FAB005' : undefined} />
      {mine && up === 'llantas' && <g className="upgrade-llantas" />}
    </g>
  );
}

/** Fórmula uno, de lado (64×32). */
function Formula({ c }: { c: AvatarConfig }) {
  const up = val(c.upgrade);
  const mine = pieceById(c.upgrade)?.phase === 'f1';
  const body = val(c.car);
  const tyre = mine && up === 'lluvia' ? '#1C7ED6' : '#ADB5BD';
  return (
    <g className="vehicle-f1">
      <Trail id={c.trail} x={8} y={15} />
      {mine && up === 'aleron-f1'
        ? <g className="upgrade-aleron-f1"><rect x={1} y={6} width={11} height={4} rx={1} fill={body} stroke={DARK} strokeWidth={0.8} /><rect x={5} y={10} width={2} height={8} fill={DARK} /></g>
        : <g><rect x={2} y={10} width={8} height={2.5} rx={1} fill={DARK} /><rect x={5} y={12} width={2} height={6} fill={DARK} /></g>}
      <path d="M4 23 L8 18 L24 17 L29 12 L38 12 L43 17 L58 19 L63 22 L63 24 L4 24 Z" fill={body} stroke="rgba(0,0,0,.35)" strokeWidth={1} />
      <path d="M30 13 L37 13 L40 17 L30 17 Z" fill={val(c.visor)} />
      {mine && up === 'halo' && <path className="upgrade-halo" d="M27 14 C29 8 38 8 41 14" fill="none" stroke={DARK} strokeWidth={1.8} />}
      <rect x={56} y={22} width={8} height={2.5} rx={1} fill={DARK} />
      {[14, 51].map((cx) => (
        <g key={cx} className={mine && up === 'lluvia' ? 'upgrade-lluvia' : undefined}>
          <circle cx={cx} cy={24} r={6.5} fill={DARK} stroke={tyre} strokeWidth={1.8} />
          <circle cx={cx} cy={24} r={2.5} fill="#868E96" />
        </g>
      ))}
    </g>
  );
}

/** Vehículo de la fase del nivel (peatón, utilitario o fórmula uno). Cabe en 64×32. */
export function VehicleShape({ config, level = 1, x = 0, y = 0 }: { config: AvatarConfig; level?: number; x?: number; y?: number }) {
  const c = resolveAvatar(config);
  const phase = phaseOf(level);
  return (
    <g transform={`translate(${x},${y})`}>
      {phase === 'walker' ? <Walker c={c} /> : phase === 'car' ? <CityCar c={c} level={level} /> : <Formula c={c} />}
    </g>
  );
}

/** Cabeza de frente (64×64): gorra para el peatón, casco con visera para los que tienen coche. */
export function HeadShape({ config, phase }: { config: AvatarConfig; phase: Phase }) {
  const c = resolveAvatar(config);
  const sticker = val(c.sticker);
  const glasses = val(c.accessory) === 'gafas';
  if (phase === 'walker') {
    return (
      <g>
        <circle cx={33} cy={33} r={20} fill={SKIN} stroke="rgba(0,0,0,.25)" />
        <g className="head-cap">
          <path d="M13 30 C13 12 53 12 53 30 Z" fill={val(c.helmet)} stroke="rgba(0,0,0,.35)" strokeWidth={1.2} />
          <path d="M40 28 L62 30 L60 33 L40 31 Z" fill={val(c.helmet)} stroke="rgba(0,0,0,.35)" />
        </g>
        {glasses ? <rect x={20} y={33} width={26} height={7} rx={3} fill="#343A40" /> : <><circle cx={26} cy={37} r={2} fill={DARK} /><circle cx={40} cy={37} r={2} fill={DARK} /></>}
        <path d="M27 45 C30 48 36 48 39 45" fill="none" stroke={DARK} strokeWidth={1.5} strokeLinecap="round" />
        <Sticker value={sticker} x={33} y={22} width={30} />
      </g>
    );
  }
  return (
    <g>
      <path d="M8 40 C8 18 22 6 34 6 C48 6 58 18 58 34 L58 50 L14 54 C10 52 8 46 8 40 Z" fill={val(c.helmet)} stroke="rgba(0,0,0,.35)" strokeWidth={1.5} />
      <path className="head-visor" d="M20 26 L56 26 L56 40 L24 40 C20 40 18 36 18 32 Z" fill={val(c.visor)} stroke="rgba(0,0,0,.3)" />
      <rect x={14} y={44} width={40} height={4} rx={2} fill="#F08C00" />
      {glasses && <rect x={22} y={16} width={26} height={7} rx={3} fill="#343A40" />}
      <Sticker value={sticker} x={34} y={17} width={30} />
    </g>
  );
}

/** Avatar completo (cabeza y vehículo de su fase) o solo la cabeza, para los huecos redondos. */
export default function AvatarView({ config, size = 96, helmetOnly = false, level = 1 }: { config: AvatarConfig | null; size?: number; helmetOnly?: boolean; level?: number }) {
  const c = resolveAvatar(config);
  const phase = phaseOf(level);
  if (helmetOnly) {
    return (
      <svg className="avatar" width={size} height={size} viewBox="0 0 64 60" role="img" aria-label={avatarLabel(c, level)}>
        <HeadShape config={c} phase={phase} />
      </svg>
    );
  }
  return (
    <svg className="avatar" width={size} height={size * 1.25} viewBox="0 0 64 80" role="img" aria-label={avatarLabel(c, level)}>
      {phase === 'walker' && <WalkerBody c={c} />}
      <HeadShape config={c} phase={phase} />
      {phase !== 'walker' && <VehicleShape config={c} level={level} y={48} />}
    </svg>
  );
}
