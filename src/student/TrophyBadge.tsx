import type { TrophyIcon } from '../motivation/trophies';

const ICONS: Record<TrophyIcon | 'lock' | 'teacher', string> = {
  check: '✓', flame: '🔥', bolt: '⚡', target: '◎', star: '★', clock: '⏱', book: '📖', flag: '🏁', lock: '🔒', teacher: '🏅',
};

/** Trofeo: icono, nombre y descripción; el estado se dice también con texto. */
export default function TrophyBadge({ name, description, icon, earned }: { name: string; description: string; icon: TrophyIcon | 'teacher'; earned: boolean }) {
  return (
    <div className={`trophy ${earned ? 'earned' : 'locked'}`} aria-label={`${name}: ${description}. ${earned ? 'Conseguido' : 'Sin conseguir'}`} role="img">
      <span className={`trophy-icon ${icon}`} aria-hidden="true">{earned ? ICONS[icon] : ICONS.lock}</span>
      <strong className="small">{name}</strong>
      <span className="muted small">{description}</span>
    </div>
  );
}
