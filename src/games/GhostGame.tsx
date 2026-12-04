import type { AvatarConfig } from '../data/motivation';
import TextView from '../practice/TextView';
import { VehicleShape } from '../student/AvatarView';
import { ghostPos, type GhostState } from './ghost';

const TRACK = 900;

/** Pantalla del duelo: tu coche y el fantasma en dos carriles, y la frase debajo. */
export default function GhostView({ s, avatar, level = 1 }: { s: GhostState; avatar: AvatarConfig | null; level?: number }) {
  const len = s.typing.target.length || 1;
  const me = s.typing.typed.length / len;
  const ghost = ghostPos(s) / len;
  return (
    <div className="ghost-game stack">
      <div className="game-hud row">
        <span>Fantasma: <strong>{s.ghostPpm} PPM</strong></span>
        <span>{me >= ghost ? 'Vas por delante' : 'El fantasma va por delante'}</span>
      </div>
      <svg viewBox="0 0 1000 130" className="ghost-track" role="img" aria-label={`Tú: ${Math.round(me * 100)} %. Fantasma: ${Math.round(ghost * 100)} %.`}>
        <line x1="20" y1="65" x2="980" y2="65" className="race-line" />
        <line x1={TRACK + 70} y1="5" x2={TRACK + 70} y2="125" className="race-flag goal" />
        <g opacity="0.35"><VehicleShape config={{} as AvatarConfig} level={5} x={10 + ghost * TRACK} y={18} /></g>
        <text x={14 + ghost * TRACK} y={14} className="race-tick">Fantasma</text>
        <VehicleShape config={avatar ?? ({} as AvatarConfig)} level={level} x={10 + me * TRACK} y={80} />
      </svg>
      <div className="ghost-text"><TextView state={s.typing} /></div>
    </div>
  );
}
