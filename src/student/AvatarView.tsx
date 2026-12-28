import type { AvatarConfig } from '../data/motivation';
import { PHASES, phaseOf, pieceById, resolveAvatar, type Phase } from '../motivation/avatar';

const val = (id: string) => pieceById(id)?.value ?? '';
const DARK = '#212529';
const PANTS = '#364FC7';

/** Tono de piel elegido y uno algo más oscuro para orejas y cuello. */
function skinOf(c: AvatarConfig) {
  const skin = val(c.skin);
  return { skin, shade: shade(skin, 0.88) };
}
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(v * k).toString(16).padStart(2, '0');
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}
/** Pelo: castaño, más oscuro con las pieles oscuras. */
const hairOf = (c: AvatarConfig) => (c.skin === 'k-morena' || c.skin === 'k-oscura' ? '#2B1B10' : '#5C3B1E');
const bodyOf = (c: AvatarConfig) => val(c.body) as 'neutro' | 'chica' | 'chico';
export function avatarLabel(cfg: AvatarConfig, level = 1): string {
  const c = resolveAvatar(cfg);
  const phase = PHASES.find((p) => p.id === phaseOf(level))!.name.toLowerCase();
  return `Avatar: ${phase}, ${Object.values(c).filter((id) => id !== 'b-neutro').map((id) => (pieceById(id)?.name ?? '').toLowerCase()).join(', ')}`;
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

/** Rueda: neumático, banda lateral opcional, llanta y buje. `spokes` dibuja radios (llantas deportivas). */
function Wheel({ cx, cy, r, rim = '#CED4DA', band, spokes = false }: { cx: number; cy: number; r: number; rim?: string; band?: string; spokes?: boolean }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#1B1E21" />
      {band && <circle cx={cx} cy={cy} r={r * 0.78} fill="none" stroke={band} strokeWidth={r * 0.14} />}
      <circle cx={cx} cy={cy} r={r * 0.52} fill={rim} stroke="rgba(0,0,0,.35)" strokeWidth={0.4} />
      {spokes && [0, 72, 144, 216, 288].map((deg) => {
        const t = (deg * Math.PI) / 180;
        return <line key={deg} x1={cx} y1={cy} x2={cx + Math.cos(t) * r * 0.5} y2={cy + Math.sin(t) * r * 0.5} stroke="rgba(0,0,0,.45)" strokeWidth={0.6} />;
      })}
      <circle cx={cx} cy={cy} r={r * 0.16} fill="#495057" />
    </g>
  );
}

const Shadow = ({ rx = 28 }: { rx?: number }) => <ellipse cx={32} cy={30.6} rx={rx} ry={1.4} fill="rgba(0,0,0,.18)" />;

/** Avatar a pie corriendo, de lado (64×32): camiseta del color elegido y gorra del color del casco. */
function Walker({ c }: { c: AvatarConfig }) {
  const shirt = val(c.car);
  const cap = val(c.helmet);
  const hair = hairOf(c);
  const { skin, shade: skinShade } = skinOf(c);
  const edge = { stroke: 'rgba(0,0,0,.35)', strokeWidth: 0.35, strokeLinejoin: 'round' } as const;
  const limb = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <g className="vehicle-walker">
      <Trail id={c.trail} x={21} y={13} />
      {/* brazo de delante (el más lejano), pierna de atrás y su zapatilla */}
      <path d="M35.6 12.4 L37.6 15.2 L40.2 13.6" {...limb} stroke={skinShade} strokeWidth={1.9} />
      <path d="M34.6 10.6 L38.2 13.8 L36.2 15.4 L34 14 Z" fill={shade(shirt, 0.8)} {...edge} />
      <path d="M32.6 18.4 L29.8 22.4 L25.2 23.1" {...limb} stroke={shade(PANTS, 0.75)} strokeWidth={3} />
      <path d="M24.4 21.6 L22.6 21.1 Q21.2 21.3 21.2 23.4 Q21.2 26.6 22.7 27.3 Q23.8 27.3 23.8 25.6 L24.9 24.3 Z" fill="#E9ECEF" {...edge} />
      {/* pierna de delante y su zapatilla */}
      <path d="M33.2 18.2 L37.4 21.4 L38.2 26.4" {...limb} stroke={PANTS} strokeWidth={3.4} />
      <path d="M37 27.4 L39.6 27.2 L43 28.1 Q43.9 28.6 43.3 29.2 L37.4 30.6 Q36.6 30.4 37 27.4 Z" fill="#fff" {...edge} />
      <path d="M37 29.7 L43.2 28.4" stroke="rgba(0,0,0,.25)" strokeWidth={0.35} />
      {/* cuello y camiseta */}
      <path className="avatar-skin" d="M33.4 8.6 L36 9.4 L35.8 11.4 L33 10.8 Z" fill={skin} />
      <path d="M32 10 Q34.2 11.4 36 10.7 Q37.4 12.4 36.5 14.4 L35.4 18.3 Q32.4 19.4 29.8 18 Q31.2 14.4 30.8 11 Z" fill={shirt} {...edge} />
      {/* brazo de atrás (el más cercano), por encima de la camiseta */}
      <path d="M30.6 11.8 L27.8 12.8 L28.1 16" {...limb} stroke={skinShade} strokeWidth={2} />
      <path d="M32.4 10 Q30.6 9.8 29 10.8 L29.7 13.7 L33 13 Q33.6 11 32.4 10 Z" fill={shirt} {...edge} />
      <circle className="avatar-skin" cx={28.3} cy={16.8} r={1.4} fill={skin} />
      <circle className="avatar-skin" cx={40.6} cy={13} r={1.4} fill={skin} />
      {/* pelo; coleta por detrás si es chica */}
      {bodyOf(c) === 'chica' && <path className="hair-ponytail" d="M31.6 5.2 Q26.6 5 26.4 11 Q29 10.4 32 7.8 Z" fill={hair} />}
      <path d="M30.8 5 Q30.8 8.4 33.4 9.6 L35.6 8 L37.6 4.4 Z" fill={hair} />
      {/* cara de perfil, oreja, ojo, ceja y sonrisa */}
      <path className="avatar-skin" d="M34.2 5 L38.6 4.6 L38.8 6.6 L39.5 7.5 L38.8 8.1 Q38.7 10.2 36.9 10.2 Q34.4 10 33.8 8 Z" fill={skin} />
      <circle className="avatar-skin" cx={33.7} cy={7.3} r={1} fill={skin} />
      <path d="M33.5 6.9 Q34.2 7.2 33.7 7.8" fill="none" stroke="rgba(0,0,0,.35)" strokeWidth={0.3} />
      <ellipse cx={37.4} cy={6.6} rx={0.75} ry={0.95} fill="#fff" />
      <ellipse cx={37.6} cy={6.7} rx={0.45} ry={0.7} fill={DARK} />
      <path d="M36.9 8.7 Q37.8 9 38.5 8.4 Q38.2 9.7 36.9 8.7 Z" fill="#7A1F1F" />
      {/* gorra con brillo y visera */}
      <path d="M30.4 6 Q30 1 35 0.9 Q38.2 1 39 4 L41.6 3.6 Q42.4 4 41.4 4.7 Q39.4 5.5 37.4 4.9 Q33.6 4.5 30.4 6 Z" fill={cap} {...edge} />
      <path d="M32.2 3.4 Q33 2 35 1.9" {...limb} stroke="rgba(255,255,255,.45)" strokeWidth={0.6} />
    </g>
  );
}

/** Cuerpo a pie bajo la cabeza grande (avatar completo, 64×80): camiseta del color elegido. */
function WalkerBody({ c }: { c: AvatarConfig }) {
  const shirt = val(c.car);
  const { skin, shade: skinShade } = skinOf(c);
  return (
    <g className="walker-body">
      <Trail id={c.trail} x={22} y={72} />
      <rect x={28} y={50} width={8} height={7} fill={skinShade} />
      {/* manos */}
      <circle className="avatar-skin" cx={12.5} cy={69} r={3} fill={skin} />
      <circle className="avatar-skin" cx={51.5} cy={69} r={3} fill={skin} />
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

/** Coche utilitario de lado, mirando a la derecha (64×32): carrocería del color elegido y cristales del color de la visera. */
function CityCar({ c, level }: { c: AvatarConfig; level: number }) {
  const up = val(c.upgrade);
  const mine = pieceById(c.upgrade)?.phase === 'car';
  const body = val(c.car);
  const glass = val(c.visor);
  const sport = mine && up === 'llantas';
  return (
    <g className="vehicle-car">
      <Shadow />
      <Trail id={c.trail} x={8} y={16} />
      {val(c.accessory) === 'antena' && <g><line x1={37} y1={7.6} x2={41} y2={0.5} stroke="#495057" strokeWidth={0.9} /><circle cx={41} cy={0.8} r={1} fill="#E03131" /></g>}
      {mine && up === 'escape' && (
        <g className="upgrade-escape">
          <rect x={0.5} y={23.2} width={6} height={1.6} rx={0.8} fill="#ADB5BD" stroke="#495057" strokeWidth={0.4} />
          <rect x={0.5} y={25.4} width={6} height={1.6} rx={0.8} fill="#ADB5BD" stroke="#495057" strokeWidth={0.4} />
        </g>
      )}
      {/* carrocería */}
      <path d="M4.5 24.5 Q3.8 19.5 6 17.6 L14 15.6 Q16.5 8.6 22 7.6 L38.5 7.6 Q42.5 7.8 46.5 12 L50 15.4 Q56.5 16.2 59 18.6 Q60.4 21 59.8 24.5 Z"
        fill={body} stroke="rgba(0,0,0,.4)" strokeWidth={0.8} strokeLinejoin="round" />
      {/* sombra baja y brillo del lateral */}
      <path d="M4.6 21.5 L59.9 21.5 L59.8 24.5 L4.5 24.5 Z" fill="rgba(0,0,0,.16)" />
      <path d="M7 17.4 L50 16.6" stroke="rgba(255,255,255,.45)" strokeWidth={0.8} strokeLinecap="round" />
      {/* pasos de rueda */}
      <circle cx={16} cy={25} r={6.8} fill="#2B2F33" />
      <circle cx={48} cy={25} r={6.8} fill="#2B2F33" />
      {/* cristales con reflejo */}
      <path d="M17.6 15.2 Q19.6 9.6 23.6 9.3 L30.4 9.3 L30.4 15.2 Z" fill={glass} stroke="rgba(0,0,0,.3)" strokeWidth={0.5} />
      <path d="M32.4 9.3 L38.2 9.3 Q41.3 9.4 44.4 12.4 L46.9 15.2 L32.4 15.2 Z" fill={glass} stroke="rgba(0,0,0,.3)" strokeWidth={0.5} />
      <path d="M34.5 14 L38 10.4 M37.2 14 L40 11.2" stroke="rgba(255,255,255,.6)" strokeWidth={0.7} strokeLinecap="round" />
      {/* puerta, tirador y retrovisor */}
      <path d="M31.4 8.2 L31.4 23 M46.6 16 Q46.8 20 46 23" fill="none" stroke="rgba(0,0,0,.28)" strokeWidth={0.6} />
      <rect x={33} y={17.4} width={3} height={0.9} rx={0.45} fill="rgba(0,0,0,.4)" />
      <path d="M44.6 14.2 L47.4 13.4 L47.6 15.2 L45 15.4 Z" fill={body} stroke="rgba(0,0,0,.4)" strokeWidth={0.4} />
      {/* parachoques y luces */}
      <rect x={3.4} y={21.8} width={5.4} height={2.6} rx={1.2} fill="#495057" />
      <rect x={55.6} y={21.8} width={5.4} height={2.6} rx={1.2} fill="#495057" />
      <rect x={5} y={17.6} width={2} height={3} rx={0.6} fill="#E03131" />
      <path d="M56.2 18 Q58.6 18.4 59.3 20.2 L56.2 20.2 Z" fill={mine && up === 'faros' ? '#FFE066' : '#FFF9DB'} stroke="rgba(0,0,0,.3)" strokeWidth={0.3} />
      {mine && up === 'faros' && <path className="upgrade-faros" d="M59.5 18.6 L64 16.5 L64 22.5 L59.5 20.4 Z" fill="#FFE066" opacity={0.55} />}
      {val(c.accessory) === 'aleron' && <path d="M12.5 7.8 L21.5 7.2 L21 9.2 L14.5 9.6 Z" fill="#343A40" />}
      {mine && up === 'dorsal' && (
        <g className="upgrade-dorsal">
          <circle cx={40} cy={18.8} r={3.6} fill="#fff" stroke={DARK} strokeWidth={0.6} />
          <text x={40} y={19.2} fontSize={4.6} fontWeight={800} textAnchor="middle" dominantBaseline="middle" fill={DARK}>{level}</text>
        </g>
      )}
      <g className={sport ? 'upgrade-llantas' : undefined}>
        <Wheel cx={16} cy={25} r={5.6} rim={sport ? '#FAB005' : undefined} spokes={sport} />
        <Wheel cx={48} cy={25} r={5.6} rim={sport ? '#FAB005' : undefined} spokes={sport} />
      </g>
    </g>
  );
}

/** Fórmula uno de lado, mirando a la derecha (64×32): piloto con el casco y la visera elegidos. */
function Formula({ c }: { c: AvatarConfig }) {
  const up = val(c.upgrade);
  const mine = pieceById(c.upgrade)?.phase === 'f1';
  const body = val(c.car);
  const rain = mine && up === 'lluvia';
  return (
    <g className="vehicle-f1">
      <Shadow rx={30} />
      <Trail id={c.trail} x={6} y={17} />
      {/* alerón trasero */}
      {mine && up === 'aleron-f1' ? (
        <g className="upgrade-aleron-f1">
          <rect x={0.5} y={4.5} width={1.8} height={17} fill={DARK} />
          <rect x={0.5} y={5} width={10} height={3.4} rx={0.8} fill={body} stroke={DARK} strokeWidth={0.6} />
          <rect x={1.5} y={9.4} width={8.5} height={2} rx={0.6} fill={body} stroke={DARK} strokeWidth={0.5} />
          <rect x={6.6} y={11} width={1.6} height={8} fill={DARK} />
        </g>
      ) : (
        <g>
          <rect x={1} y={9} width={1.5} height={12} fill={DARK} />
          <rect x={1} y={9} width={8} height={2.4} rx={0.6} fill={DARK} />
          <rect x={6.4} y={11} width={1.5} height={8} fill={DARK} />
        </g>
      )}
      {/* fondo plano */}
      <path d="M6 26 L58 26 L58 27.2 L6 27.2 Z" fill={DARK} />
      {/* carrocería: motor, toma de aire, cabina y morro */}
      <path d="M7 25.5 L7 18.5 Q7.4 15.8 10.5 15.3 L15.5 13.8 Q18.5 8.6 22.5 8.4 L25.5 8.4 Q27.6 8.6 28.2 11 L29 15 L37 15 Q40.5 15.2 43.5 17.2 L59.5 20.4 Q63 21.1 63.2 22.6 L63.2 23.8 L44 24.6 L42 26 L20 26 L17.5 25.5 Z"
        fill={body} stroke="rgba(0,0,0,.4)" strokeWidth={0.8} strokeLinejoin="round" />
      <ellipse cx={24} cy={10.2} rx={1.4} ry={1.1} fill={DARK} />
      {/* pontón lateral con su toma de aire */}
      <path d="M19 18.4 L38.4 18.4 Q40.4 18.6 41 20.4 L41 24.6 L19.5 24.6 Z" fill="rgba(0,0,0,.14)" />
      <path d="M38.6 18.6 L41 18.6 Q41.6 20 41.6 21.6 L41.6 22.4 L38.6 22.4 Z" fill={DARK} />
      <path d="M43 19.6 L60 22.2" stroke="rgba(255,255,255,.55)" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M10 16.4 L27 15.8" stroke="rgba(255,255,255,.35)" strokeWidth={0.7} strokeLinecap="round" />
      {/* piloto */}
      <circle cx={32.2} cy={12.8} r={3.6} fill={val(c.helmet)} stroke="rgba(0,0,0,.4)" strokeWidth={0.5} />
      <path d="M32.6 11.2 L35.7 11.2 Q35.9 13.3 34.9 14.1 L32.6 14.1 Z" fill={val(c.visor)} stroke="rgba(0,0,0,.3)" strokeWidth={0.3} />
      <rect x={37.6} y={14} width={2.2} height={1} rx={0.4} fill={DARK} />
      {mine && up === 'halo' && <path className="upgrade-halo" d="M28.6 15.2 Q29 8.6 33 8.4 Q36.4 8.4 39.6 15.6" fill="none" stroke={DARK} strokeWidth={1.5} strokeLinecap="round" />}
      {/* alerón delantero */}
      <rect x={52} y={26} width={11.5} height={1.8} rx={0.6} fill={body} stroke={DARK} strokeWidth={0.5} />
      <rect x={61.8} y={22.8} width={1.6} height={5} rx={0.4} fill={DARK} />
      {[12.5, 50].map((cx) => (
        <g key={cx} className={rain ? 'upgrade-lluvia' : undefined}>
          <Wheel cx={cx} cy={24.2} r={cx < 30 ? 6.8 : 6.2} rim="#495057" band={rain ? '#1C7ED6' : '#E03131'} />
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

/** Pelo según «chica o chico»: melena hasta los hombros, corto, o media melena si no se indica. */
function Hair({ c, color }: { c: AvatarConfig; color: string }) {
  const body = bodyOf(c);
  if (body === 'chica') {
    return <path className="hair-long" d="M13.5 29 Q11 44 12.5 56 Q16 58 20 55.5 Q17 46 18.5 31 Z M50.5 29 Q53 44 51.5 56 Q48 58 44 55.5 Q47 46 45.5 31 Z" fill={color} />;
  }
  if (body === 'chico') return <path className="hair-short" d="M14.5 30 Q15 34 16.5 36 L17.5 31 Z M49.5 30 Q49 34 47.5 36 L46.5 31 Z" fill={color} />;
  return <path className="hair-mid" d="M14.5 30 Q15 37 18 40 L18.5 31 Z M49.5 30 Q49 37 46 40 L45.5 31 Z" fill={color} />;
}

/** Cabeza de frente (64×64): gorra a pie, casco con visera para los que tienen coche. */
export function HeadShape({ config, phase }: { config: AvatarConfig; phase: Phase }) {
  const c = resolveAvatar(config);
  const sticker = val(c.sticker);
  const glasses = val(c.accessory) === 'gafas';
  const hair = hairOf(c);
  if (phase === 'walker') {
    const cap = val(c.helmet);
    const { skin, shade: skinShade } = skinOf(c);
    const lashes = bodyOf(c) === 'chica' && !glasses;
    return (
      <g>
        {/* orejas, pelo y cara */}
        <circle cx={14.5} cy={36} r={3.2} fill={skinShade} />
        <circle cx={49.5} cy={36} r={3.2} fill={skinShade} />
        <circle className="avatar-skin" cx={32} cy={34} r={18} fill={skin} stroke="rgba(0,0,0,.2)" strokeWidth={0.8} />
        <Hair c={c} color={hair} />
        {lashes && <path d="M21.6 37.4 L20.6 36.3 M28.4 37.4 L29.4 36.3 M35.6 37.4 L34.6 36.3 M42.4 37.4 L43.4 36.3" stroke={DARK} strokeWidth={0.8} strokeLinecap="round" />}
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
      {bodyOf(c) === 'chica' && <path className="hair-ponytail" d="M10 30 Q1 33 3 46 Q6 40 11 39 Z" fill={hair} />}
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
