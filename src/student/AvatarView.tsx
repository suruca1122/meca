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

/** Línea de contorno de brazos y manos: la misma en los dos, para que se lean como una sola pieza. */
const outline = (skin: string) => shade(skin, 0.6);
/** Puño con los dedos plegados y el pulgar hacia arriba o recogido encima (`up`); la muñeca queda a la izquierda y el origen es su centro. */
const Fist = ({ skin, transform, up = false }: { skin: string; transform: string; up?: boolean }) => (
  <g transform={transform} stroke={outline(skin)} strokeWidth={0.45} strokeLinecap="round" strokeLinejoin="round">
    <path className="avatar-skin" d={`${up ? 'M-1.6 -2.2 Q-.9 -3.4 -1 -5.2 Q-.9 -6.7 .3 -6.7 Q1.6 -6.6 1.6 -5 Q1.6 -3.6 1.3 -2.6 L2 -2.5' : 'M-1.6 -2.2 L2 -2.5'} Q3.1 -2.3 3 -1.2 Q3.4 -.5 3 .2 Q3.3 1 2.7 1.6 Q2.8 2.9 1.6 2.9 L-1.4 2.9 Q-2.8 2.8 -2.9 1 L-2.9 -.6 Q-2.8 -1.6 -1.6 -2.2 Z`} fill={skin} />
    <path d="M1.3 -2.6 L.4 -2.4 Q-.4 -1.8 .3 -1.2 L3 -1.2 M.3 -1.2 Q-.4 -.5 .3 .2 L3 .2 M.3 .2 Q-.4 .9 .3 1.6 L2.7 1.6 M.3 1.6 Q-.2 2.3 .4 2.9" fill="none" />
    {!up && <path className="avatar-skin" d="M-2.4 -1.6 Q-1.2 -3.6 1.2 -3.5 Q2.6 -3.3 2.4 -2.4 Q2.2 -1.7 1 -1.8 Q-.2 -1.8 -.9 -.6" fill={skin} />}
  </g>
);

/** Avatar a pie corriendo, de lado (64×32): camiseta del color elegido y gorra del color del casco. */
function Walker({ c }: { c: AvatarConfig }) {
  const shirt = val(c.car);
  const cap = val(c.helmet);
  const hair = hairOf(c);
  const { skin } = skinOf(c);
  const edge = { stroke: 'rgba(0,0,0,.35)', strokeWidth: 0.35, strokeLinejoin: 'round' } as const;
  const limb = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <g className="vehicle-walker">
      <Trail id={c.trail} x={21} y={13} />
      {/* brazo de delante (el más lejano), pierna de atrás y su zapatilla */}
      <path d="M35.6 12.4 L37.6 15.2 L40.2 13.6" {...limb} stroke={outline(skin)} strokeWidth={2.27} />
      <Fist skin={skin} transform="translate(41 13.1) rotate(-31) scale(.52)" />
      <path d="M35.6 12.4 L37.6 15.2 L40.2 13.6" {...limb} stroke={skin} strokeWidth={1.8} />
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
      <path d="M30.6 11.8 L27.8 12.8 L28.1 16" {...limb} stroke={outline(skin)} strokeWidth={2.27} />
      <Fist skin={skin} transform="translate(28.2 17.2) rotate(86) scale(.52)" />
      <path d="M30.6 11.8 L27.8 12.8 L28.1 16" {...limb} stroke={skin} strokeWidth={1.8} />
      <path d="M32.4 10 Q30.6 9.8 29 10.8 L29.7 13.7 L33 13 Q33.6 11 32.4 10 Z" fill={shirt} {...edge} />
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

/** Cuerpo a pie bajo la cabeza grande (avatar completo; ocupa hasta y=89): camiseta del color elegido. */
function WalkerBody({ c }: { c: AvatarConfig }) {
  const shirt = val(c.car);
  const { skin, shade: skinShade } = skinOf(c);
  return (
    <g className="walker-body">
      <Trail id={c.trail} x={20} y={77} />
      <path d="M28.4 50 L35.6 50 L36.4 56.4 L27.6 56.4 Z" fill={skinShade} />
      {/* pantalón con costuras, y zapatillas con suela */}
      <path d="M21.4 67 L42.6 67 L42 85.4 L33.6 85.4 L32 74 L30.4 85.4 L22 85.4 Z" fill={PANTS} stroke="rgba(0,0,0,.3)" strokeWidth={0.6} strokeLinejoin="round" />
      <path d="M32 69.4 L32 74 M23.4 71 L24 84.4 M40.6 71 L40 84.4 M27.4 77.6 L30.6 77 M36.6 77.6 L33.4 77" stroke="rgba(0,0,0,.22)" strokeWidth={0.5} strokeLinecap="round" />
      <path d="M18.8 88.4 Q18.6 85.6 22.4 84.4 L29.8 84.4 Q30.8 86.2 30.8 88.4 Z M45.2 88.4 Q45.4 85.6 41.6 84.4 L34.2 84.4 Q33.2 86.2 33.2 88.4 Z" fill="#fff" stroke="rgba(0,0,0,.4)" strokeWidth={0.5} strokeLinejoin="round" />
      <path d="M19 87.3 L30.7 87.3 M45 87.3 L33.3 87.3 M23.6 85.8 L27 85.8 M40.4 85.8 L37 85.8" stroke="rgba(0,0,0,.3)" strokeWidth={0.5} strokeLinecap="round" />
      {/* brazos doblados, con el pulgar hacia arriba */}
      {['', 'translate(64 0) scale(-1 1)'].map((flip) => (
        <g key={flip} transform={flip || undefined}>
          <path d="M18 62 L15.2 68.2 L10.8 65.4" fill="none" stroke={outline(skin)} strokeWidth={4.4} strokeLinecap="round" strokeLinejoin="round" />
          <Fist up skin={skin} transform="translate(9 64.6) scale(-1 1)" />
          <path d="M18 62 L15.2 68.2 L10.8 65.4" fill="none" stroke={skin} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      {/* camiseta de manga corta: mangas, tronco, cuello y pliegues */}
      <path d="M23.4 55.6 Q17.8 56.4 14.8 62 L19.8 65.4 L24 61.6 Z M40.6 55.6 Q46.2 56.4 49.2 62 L44.2 65.4 L40 61.6 Z"
        fill={shade(shirt, 0.88)} stroke="rgba(0,0,0,.3)" strokeWidth={0.7} strokeLinejoin="round" />
      <path d="M27.4 54.4 Q32 58.8 36.6 54.4 Q41.4 55.2 42.2 57 L43 69 Q32 70.8 21 69 L21.8 57 Q22.6 55.2 27.4 54.4 Z"
        fill={shirt} stroke="rgba(0,0,0,.3)" strokeWidth={0.7} strokeLinejoin="round" />
      <path d="M26.6 55 Q32 60.4 37.4 55" fill="none" stroke="rgba(0,0,0,.25)" strokeWidth={0.8} />
      <path d="M21.3 67.6 Q32 69.4 42.7 67.6 M22 60.6 L24.6 63 M42 60.6 L39.4 63" fill="none" stroke="rgba(0,0,0,.2)" strokeWidth={0.6} strokeLinecap="round" />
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
      {val(c.accessory) === 'antena' && <g><line x1={30} y1={7} x2={26.5} y2={0.8} stroke="#495057" strokeWidth={0.9} /><circle cx={26.5} cy={1.1} r={1} fill="#E03131" /></g>}
      {mine && up === 'escape' && (
        <g className="upgrade-escape">
          <rect x={0.5} y={24.2} width={7} height={1.6} rx={0.8} fill="#ADB5BD" stroke="#495057" strokeWidth={0.4} />
          <rect x={0.5} y={26.4} width={7} height={1.6} rx={0.8} fill="#ADB5BD" stroke="#495057" strokeWidth={0.4} />
        </g>
      )}
      {/* carrocería: portón trasero, techo, capó corto y morro */}
      <path d="M9.6 7.8 Q16 6.3 24.5 6.3 Q32 6.3 36.4 7.7 Q41 9.6 47.2 14.2 Q53.6 14.8 56.6 16.4 Q59.4 18.4 60 21.6 L60.5 25.4 Q60.4 27 58.4 27.2 L6.6 27.2 Q3.6 26.8 3.5 24.6 Q3.4 21.4 4.6 19.6 Q5 14.4 9.6 7.8 Z"
        fill={body} stroke="rgba(0,0,0,.4)" strokeWidth={0.7} strokeLinejoin="round" />
      {/* brillos del techo y del lateral, y sombra baja */}
      <path d="M14 7.5 Q24 6.5 34 7.7" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M8.6 16.6 Q30 15.4 54.6 17.4" fill="none" stroke="rgba(255,255,255,.4)" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M3.6 23.4 Q30 24.8 60.2 23.4 L60.5 25.4 Q60.4 27 58.4 27.2 L6.6 27.2 Q3.6 26.8 3.5 24.6 Z" fill="rgba(0,0,0,.18)" />
      {/* cristales: marco oscuro, tres ventanillas, luna y reflejo */}
      <path d="M11.6 13.4 Q13 9.6 15.4 8.4 Q25 7.4 34.4 8.4 Q38.6 10.4 42.6 15.4 L28 15 L14.2 14.4 Z" fill={DARK} strokeLinejoin="round" />
      <path d="M12.7 12.9 Q13.8 10.3 15.4 9.4 L14.7 13.6 Z" fill={glass} />
      <path d="M16.3 13.7 L17.2 9.1 Q21.6 8.6 26.4 8.5 L26.4 14.1 Z" fill={glass} />
      <path d="M28.4 8.5 Q31.6 8.6 34 9.2 Q37.6 11 40.6 14.7 L29 14.2 Z" fill={glass} />
      <path d="M37.4 8.8 Q41.4 10.6 45.8 14.2 L44.2 14.4 Q41 11.2 37.4 8.8 Z" fill={glass} stroke="rgba(0,0,0,.3)" strokeWidth={0.3} />
      <path d="M31 13.2 L34 10.2 M33.6 13.2 L35.8 11" stroke="rgba(255,255,255,.65)" strokeWidth={0.7} strokeLinecap="round" />
      {/* puertas, tiradores y retrovisor */}
      <path d="M27.6 15 L27.8 25.4 L42.6 25.4 Q44 20.6 42.8 15.6 M14.6 14.6 Q14.8 18 17.4 20 Q18.8 22 19.4 25.4 L27.8 25.4" fill="none" stroke="rgba(0,0,0,.3)" strokeWidth={0.45} />
      <rect x={16.4} y={16.7} width={3.2} height={0.9} rx={0.45} fill="rgba(0,0,0,.4)" />
      <rect x={29.4} y={17} width={3.2} height={0.9} rx={0.45} fill="rgba(0,0,0,.4)" />
      <path d="M39.2 15.4 Q38.8 13.2 40.4 13 Q42.6 13 42.6 14.6 L42.2 15.8 Z" fill={body} stroke="rgba(0,0,0,.45)" strokeWidth={0.4} />
      {/* luces y toma de aire delantera */}
      <path d="M6 15 L8.4 14.8 Q8.6 17.4 7 18.8 L4.9 19 Q5 16.6 6 15 Z" fill="#E03131" stroke="rgba(0,0,0,.35)" strokeWidth={0.3} />
      <ellipse cx={56.8} cy={18.9} rx={1.7} ry={2} transform="rotate(-24 56.8 18.9)" fill={mine && up === 'faros' ? '#FFE066' : '#FFF9DB'} stroke="rgba(0,0,0,.4)" strokeWidth={0.4} />
      <rect x={58} y={22.2} width={1.6} height={2.6} rx={0.7} fill={DARK} />
      {mine && up === 'faros' && <path className="upgrade-faros" d="M58.4 17.6 L64 15.4 L64 23 L58.4 20.4 Z" fill="#FFE066" opacity={0.55} />}
      {val(c.accessory) === 'aleron' && <path d="M4.6 5.4 L14.6 4.4 L14.2 6.2 L11.6 6.6 L11.2 8 L9.4 8.2 L9.4 6.8 L5.2 7.2 Z" fill="#343A40" stroke="rgba(255,255,255,.25)" strokeWidth={0.3} />}
      {mine && up === 'dorsal' && (
        <g className="upgrade-dorsal">
          <circle cx={36} cy={20.6} r={3.6} fill="#fff" stroke={DARK} strokeWidth={0.6} />
          <text x={36} y={21} fontSize={4.6} fontWeight={800} textAnchor="middle" dominantBaseline="middle" fill={DARK}>{level}</text>
        </g>
      )}
      {/* pasos de rueda y ruedas */}
      <circle cx={12.4} cy={25.4} r={6} fill="#2B2F33" />
      <circle cx={50.4} cy={25.4} r={6} fill="#2B2F33" />
      <g className={sport ? 'upgrade-llantas' : undefined}>
        <Wheel cx={12.4} cy={25.6} r={5.1} rim={sport ? '#FAB005' : undefined} spokes={sport} />
        <Wheel cx={50.4} cy={25.6} r={5.1} rim={sport ? '#FAB005' : undefined} spokes={sport} />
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
          <path d="M6.6 9 L8.8 9 L10.4 19 L7.6 19 Z" fill={DARK} />
          <path d="M1 5.4 L11.4 4.4 L11.4 7.2 L1 8.4 Z M1.8 10 L10.6 9 L10.6 11 L1.8 12.2 Z" fill={body} stroke={DARK} strokeWidth={0.5} strokeLinejoin="round" />
          <path d="M0.4 4.8 L2.8 4.6 L4 18.6 L1.4 18.6 Z" fill={DARK} />
        </g>
      ) : (
        <g fill={DARK}>
          <path d="M6.4 12 L8.6 12 L10.4 19.6 L7.6 19.6 Z" />
          <path d="M3 10.2 L10.2 9.8 L10.4 13 L3 13.4 Z" fill="#343A40" />
          <path d="M1 10.4 L5.4 10.2 L6.2 18.8 L2.2 18.8 Z" />
        </g>
      )}
      {/* fondo plano y suspensión delantera */}
      <path d="M12 26 L45.6 25.6 L46 27.8 L36.4 28.6 L12 27.6 Z" fill={DARK} />
      <path d="M43.4 20.6 L49.6 24 M43.4 23.6 L49.6 25.6" stroke={DARK} strokeWidth={0.8} />
      {/* carrocería: cubierta motor, toma de aire, cabina y morro */}
      <path d="M9.6 18.8 Q16 15.4 21.4 11.4 Q23.4 9.8 26 9.6 L29.6 9.8 L29.4 13.4 L28.6 17.6 L36 17.6 Q41 16.8 45.6 18.2 Q54.4 20.8 62.4 25.4 Q62.8 26.8 61.2 26.9 L52.4 24.6 L44 25.4 L34.6 26.2 L19.6 26.6 Q14.8 25.6 13.6 22.4 Z"
        fill={body} stroke="rgba(0,0,0,.4)" strokeWidth={0.7} strokeLinejoin="round" />
      <path d="M28.2 10.4 Q29.8 10.4 29.8 11.8 Q29.8 13.2 28.4 13.2 Q27.6 11.8 28.2 10.4 Z" fill={DARK} />
      <rect x={24.8} y={8.8} width={3.2} height={1} rx={0.4} fill={DARK} />
      {/* pontón lateral con su toma de aire, y brillos */}
      <path d="M15.4 22 Q20 19.4 33.6 19.6 L35 25.8 L19.8 26.2 Q16.2 25.2 15.4 22 Z" fill="rgba(0,0,0,.16)" />
      <path d="M33.4 19.6 L36.8 19.8 Q35.6 22 36 25 L34.6 25.6 Q33.2 22.6 33.4 19.6 Z" fill={DARK} />
      <path d="M13.6 18.6 Q19.4 15.6 24 11.4" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M17.4 21.2 Q23 20 32 20.4 M39 18.6 Q48 18.8 57.4 23.6" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth={0.7} strokeLinecap="round" />
      {/* piloto y retrovisor */}
      <path d="M29.6 17.6 A3.3 3.3 0 1 1 35.4 17.6 Z" fill={val(c.helmet)} stroke="rgba(0,0,0,.45)" strokeWidth={0.5} />
      <path d="M33 14.4 L35.6 14.6 Q36 16 35.4 17 L33.2 16.8 Q32.4 15.6 33 14.4 Z" fill={val(c.visor)} stroke="rgba(0,0,0,.35)" strokeWidth={0.3} />
      <path d="M30.8 14.4 Q31.4 13.5 32.6 13.4" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth={0.5} strokeLinecap="round" />
      <path d="M39 18 L39 16.8" stroke={DARK} strokeWidth={0.5} />
      <rect x={37.8} y={15.6} width={2.6} height={1.5} rx={0.6} fill={body} stroke="rgba(0,0,0,.5)" strokeWidth={0.3} />
      {mine && up === 'halo' && <path className="upgrade-halo" d="M28.8 16.6 Q29.2 11.4 33 11.4 Q36.8 11.6 38.6 17.6" fill="none" stroke={DARK} strokeWidth={1.4} strokeLinecap="round" />}
      {/* alerón delantero */}
      <path d="M55.4 28.2 L63.4 27.8 L63.4 29 L55.4 29.4 Z" fill={DARK} />
      <path d="M56.4 25.4 L61.6 26.4 L62.2 29 L56 29 Z" fill={body} stroke="rgba(0,0,0,.45)" strokeWidth={0.5} strokeLinejoin="round" />
      {[8.2, 49.8].map((cx) => (
        <g key={cx} className={rain ? 'upgrade-lluvia' : undefined}>
          <Wheel cx={cx} cy={cx < 30 ? 24.2 : 24.8} r={cx < 30 ? 6.4 : 5.8} rim="#495057" band={rain ? '#1C7ED6' : '#E03131'} spokes />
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
    return <path className="hair-long" d="M12.8 29 Q7.6 41 10.4 55.4 Q15.4 58.6 20.4 56 Q16.4 48.6 17 41 L19.4 32 Z M51.2 29 Q56.4 41 53.6 55.4 Q48.6 58.6 43.6 56 Q47.6 48.6 47 41 L44.6 32 Z" fill={color} />;
  }
  if (body === 'chico') return <path className="hair-short" d="M13.8 29 Q13.4 34 14.8 38 Q17 36.4 18.4 32 Z M50.2 29 Q50.6 34 49.2 38 Q47 36.4 45.6 32 Z" fill={color} />;
  return <path className="hair-mid" d="M12.6 29 Q7.4 39 12.6 47.4 Q17.4 46 17.4 40 L20.4 32 Z M51.4 29 Q56.6 39 51.4 47.4 Q46.6 46 46.6 40 L43.6 32 Z" fill={color} />;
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
        {/* orejas, cara con mentón y pelo */}
        <path d="M15.4 35 Q10.8 34.4 11 38.4 Q11.6 42.4 16.2 42.4 Z M48.6 35 Q53.2 34.4 53 38.4 Q52.4 42.4 47.8 42.4 Z" fill={skinShade} />
        <path d="M12.8 37 Q14.6 37.4 14 40 M51.2 37 Q49.4 37.4 50 40" fill="none" stroke="rgba(0,0,0,.3)" strokeWidth={0.7} strokeLinecap="round" />
        <path className="avatar-skin" d="M14.6 28 Q13.8 41 19.4 47.4 Q25 53 32 53 Q39 53 44.6 47.4 Q50.2 41 49.4 28 Z" fill={skin} stroke="rgba(0,0,0,.2)" strokeWidth={0.8} />
        <Hair c={c} color={hair} />
        {lashes && <path d="M21.6 39.4 L20 38 M22.8 38 L21.8 36.8 M42.4 39.4 L44 38 M41.2 38 L42.2 36.8" stroke={DARK} strokeWidth={0.8} strokeLinecap="round" />}
        {glasses ? <rect x={19} y={36.5} width={26} height={6.5} rx={3} fill="#343A40" /> : (
          <g>
            <path d="M22.4 36.6 Q25 35.2 27.8 36.4 M36.2 36.4 Q39 35.2 41.6 36.6" fill="none" stroke={hair} strokeWidth={1.2} strokeLinecap="round" />
            {[25.2, 38.8].map((cx) => (
              <g key={cx}>
                <ellipse cx={cx} cy={41} rx={3} ry={3.5} fill="#fff" stroke="rgba(0,0,0,.35)" strokeWidth={0.4} />
                <ellipse cx={cx} cy={41.3} rx={2} ry={2.5} fill="#5C3B1E" />
                <ellipse cx={cx} cy={41.4} rx={1.2} ry={1.6} fill={DARK} />
                <circle cx={cx + 0.8} cy={40.1} r={0.7} fill="#fff" />
              </g>
            ))}
          </g>
        )}
        <path d="M31 44.6 Q32 45.6 33 44.6" fill="none" stroke="rgba(0,0,0,.4)" strokeWidth={0.9} strokeLinecap="round" />
        <ellipse cx={20.4} cy={46} rx={2.4} ry={1.6} fill="#FF8787" opacity={0.45} />
        <ellipse cx={43.6} cy={46} rx={2.4} ry={1.6} fill="#FF8787" opacity={0.45} />
        {/* sonrisa abierta con dientes */}
        <path d="M27 46.8 Q32 48 37 46.8 Q36 51 32 51 Q28 51 27 46.8 Z" fill="#7A1F1F" stroke="rgba(0,0,0,.35)" strokeWidth={0.4} strokeLinejoin="round" />
        <path d="M27.8 47 Q32 48 36.2 47 L35.6 48.4 Q32 49.2 28.4 48.4 Z" fill="#fff" />
        {/* gorra: tapa toda la parte de arriba de la cabeza */}
        <g className="head-cap">
          <path d="M12.6 31 A19.4 19.4 0 0 1 51.4 31 Z" fill={cap} stroke="rgba(0,0,0,.35)" strokeWidth={1} />
          <path d="M32 12 L32 31 M22 15.5 Q20 23 20.5 31 M42 15.5 Q44 23 43.5 31" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth={0.8} />
          <circle cx={32} cy={11.8} r={1.6} fill={cap} stroke="rgba(0,0,0,.35)" strokeWidth={0.6} />
          <path d="M13 31 L51 31" stroke="rgba(0,0,0,.3)" strokeWidth={1.4} />
          <path d="M16 30.5 Q32 27.5 48 30.5 Q47 34.5 32 35 Q17 34.5 16 30.5 Z" fill={cap} stroke="rgba(0,0,0,.35)" strokeWidth={0.9} />
          <path d="M18 31.5 Q32 34 46 31.5" fill="none" stroke="rgba(0,0,0,.2)" strokeWidth={0.8} />
          <path d="M16.6 24 Q18.4 18.4 23 15.6" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth={1.4} strokeLinecap="round" />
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
      {phase === 'walker' ? (
        // la gorra empieza en y=10: se sube todo 9 para que quepan las piernas
        <g transform="translate(0 -9)"><WalkerBody c={c} /><HeadShape config={c} phase={phase} /></g>
      ) : (
        <><HeadShape config={c} phase={phase} /><VehicleShape config={c} level={level} y={48} /></>
      )}
    </svg>
  );
}
