import type { AvatarConfig } from '../data/motivation';
import { PHASES, phaseOf, pieceById, resolveAvatar, type Phase } from '../motivation/avatar';

const val = (id: string) => pieceById(id)?.value ?? '';
const SKIN = '#F1C27D';
const DARK = '#212529';
const SKIN_SHADE = '#E0AC69';
const HAIR = '#5C3B1E';
const PANTS = '#364FC7';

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
  const cap = val(c.helmet);
  return (
    <g className="vehicle-walker">
      <Trail id={c.trail} x={24} y={20} />
      {/* brazo y pierna de atrás, más oscuros */}
      <path d="M31 13 L27 18 L29 21" fill="none" stroke={shirt} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />
      <path d="M33 21 L29 25 L25 27" fill="none" stroke={PANTS} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} />
      <path d="M23 26.5 L26.5 28" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" opacity={0.75} />
      {/* tronco */}
      <path d="M30.5 11 Q34 9.5 37.5 11 L38 21.5 L31 21.5 Z" fill={shirt} stroke="rgba(0,0,0,.3)" strokeWidth={0.6} />
      {/* pierna y brazo de delante */}
      <path d="M35 21 L39 25 L37 30" fill="none" stroke={PANTS} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36 30.2 L41 30.2" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
      <path d="M37 13 L41 17 L44.5 14" fill="none" stroke={shirt} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={45} cy={13.5} r={1.4} fill={SKIN} />
      {/* cabeza con gorra */}
      <rect x={33} y={8.5} width={2.4} height={2.5} fill={SKIN} />
      <circle cx={34} cy={5.5} r={4} fill={SKIN} />
      <circle cx={36.3} cy={5.2} r={0.6} fill={DARK} />
      <path d="M29.8 4.6 A4.3 4.3 0 0 1 38.4 4.6 Z" fill={cap} />
      <path d="M37.5 4.2 L42 4.9 L37.5 5.4 Z" fill={cap} />
    </g>
  );
}

/** Cuerpo del peatón bajo la cabeza grande (avatar completo, 64×80): camiseta del color elegido. */
function WalkerBody({ c }: { c: AvatarConfig }) {
  const shirt = val(c.car);
  return (
    <g className="walker-body">
      <Trail id={c.trail} x={22} y={72} />
      <rect x={28} y={50} width={8} height={7} fill={SKIN_SHADE} />
      {/* manos */}
      <circle cx={12.5} cy={69} r={3} fill={SKIN} />
      <circle cx={51.5} cy={69} r={3} fill={SKIN} />
      {/* camiseta con mangas */}
      <path d="M19 57 Q32 52 45 57 L53 66 L48 69 L45 65.5 L45 73 L19 73 L19 65.5 L16 69 L11 66 Z"
        fill={shirt} stroke="rgba(0,0,0,.3)" strokeWidth={0.8} strokeLinejoin="round" />
      <path d="M27 55.5 Q32 59 37 55.5" fill="none" stroke="rgba(0,0,0,.25)" strokeWidth={1} />
      {/* pantalón y zapatillas */}
      <path d="M19.5 73 L44.5 73 L44 77 L33.5 77 L32 75 L30.5 77 L20 77 Z" fill={PANTS} />
      <path d="M19 78.6 Q24 76.4 30 78.6 Z M34 78.6 Q40 76.4 45 78.6 Z" fill="#fff" stroke="rgba(0,0,0,.35)" strokeWidth={0.6} />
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
    const cap = val(c.helmet);
    return (
      <g>
        {/* orejas, pelo y cara */}
        <circle cx={14.5} cy={36} r={3.2} fill={SKIN_SHADE} />
        <circle cx={49.5} cy={36} r={3.2} fill={SKIN_SHADE} />
        <circle cx={32} cy={34} r={18} fill={SKIN} stroke="rgba(0,0,0,.2)" strokeWidth={0.8} />
        <path d="M14.5 30 Q15 37 18 40 L18.5 31 Z M49.5 30 Q49 37 46 40 L45.5 31 Z" fill={HAIR} />
        {glasses ? <rect x={19} y={36.5} width={26} height={6.5} rx={3} fill="#343A40" /> : (
          <g>
            <ellipse cx={25} cy={39.5} rx={2.6} ry={3} fill="#fff" /><circle cx={25.6} cy={39.9} r={1.7} fill={DARK} /><circle cx={26.2} cy={39.2} r={0.5} fill="#fff" />
            <ellipse cx={39} cy={39.5} rx={2.6} ry={3} fill="#fff" /><circle cx={39.6} cy={39.9} r={1.7} fill={DARK} /><circle cx={40.2} cy={39.2} r={0.5} fill="#fff" />
          </g>
        )}
        <circle cx={20.5} cy={44.5} r={2.4} fill="#FF8787" opacity={0.45} />
        <circle cx={43.5} cy={44.5} r={2.4} fill="#FF8787" opacity={0.45} />
        <path d="M27 46.5 Q32 50 37 46.5" fill="none" stroke={DARK} strokeWidth={1.6} strokeLinecap="round" />
        {/* gorra: tapa toda la parte de arriba de la cabeza */}
        <g className="head-cap">
          <path d="M12.6 31 A19.4 19.4 0 0 1 51.4 31 Z" fill={cap} stroke="rgba(0,0,0,.35)" strokeWidth={1} />
          <path d="M32 12 L32 31 M22 15.5 Q20 23 20.5 31 M42 15.5 Q44 23 43.5 31" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth={0.8} />
          <circle cx={32} cy={11.8} r={1.6} fill={cap} stroke="rgba(0,0,0,.35)" strokeWidth={0.6} />
          <path d="M13 31 L51 31" stroke="rgba(0,0,0,.3)" strokeWidth={1.4} />
          <path d="M16 30.5 Q32 27.5 48 30.5 Q47 34.5 32 35 Q17 34.5 16 30.5 Z" fill={cap} stroke="rgba(0,0,0,.35)" strokeWidth={0.9} />
          <path d="M18 31.5 Q32 34 46 31.5" fill="none" stroke="rgba(0,0,0,.2)" strokeWidth={0.8} />
        </g>
        <Sticker value={sticker} x={32} y={23} width={26} />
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
