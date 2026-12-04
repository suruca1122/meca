import { Link } from 'react-router';
import type { AvatarConfig } from '../data/motivation';
import type { Group } from '../data/groups';
import { groupCode } from '../lib/format';
import type { Motivation } from '../motivation/summary';
import AvatarView from './AvatarView';
import { nextUnlock } from '../motivation/avatar';
import { xpForLevel } from '../motivation/xp';

const n = (x: number) => x.toLocaleString('es-ES');

/** Ficha del piloto: avatar, nivel, experiencia, racha, mejor PPM y precisión (boceto 1). */
export default function PilotCard({ name, group, avatar, m }: { name: string; group: Group | null; avatar: AvatarConfig | null; m: Motivation }) {
  const first = name.trim().split(/\s+/)[0] ?? '';
  const pct = Math.round((m.level.into / m.level.need) * 100);
  const next = nextUnlock(m.level.level);
  const left = next ? Math.max(0, xpForLevel(next.level) - m.xp) : 0;
  return (
    <section className="card stack pilot-card" aria-labelledby="h-piloto">
      <div className="row" style={{ gap: 16, alignItems: 'center' }}>
        <div className="pilot-avatar"><AvatarView config={avatar} size={60} helmetOnly level={m.level.level} /></div>
        <div>
          <div className="eyebrow">{`PILOTO · NIVEL ${m.level.level}`}</div>
          <h1 id="h-piloto">{`¡Hola, ${first}!`}</h1>
          {group && <div className="muted small">{`Grupo ${groupCode(group.level, group.number)} · ${group.name} · Profesor/a: ${group.teacherName}`}</div>}
        </div>
      </div>
      <div>
        <div className="row small" style={{ justifyContent: 'space-between' }}><span>Experiencia</span><span>{`${n(m.level.into)} / ${n(m.level.need)} XP`}</span></div>
        <div className="xp-bar" role="progressbar" aria-label="Experiencia hasta el siguiente nivel" aria-valuemin={0} aria-valuemax={m.level.need} aria-valuenow={m.level.into}>
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>
      {next && <p className="small next-unlock">{`${next.text} · te faltan ${n(left)} XP`}</p>}
      <div className="pilot-stats">
        <div><strong className="streak">{`${m.streak} ${m.streak === 1 ? 'día' : 'días'}`}</strong><span className="muted small">Racha</span></div>
        <div><strong>{m.bestPpm === null ? '—' : Math.round(m.bestPpm)}</strong><span className="muted small">Mejor PPM</span></div>
        <div><strong>{m.precision === null ? '—' : `${Math.round(m.precision * 100)}%`}</strong><span className="muted small">Precisión</span></div>
      </div>
      <Link className="btn" to="/alumno/avatar">Personalizar avatar</Link>
    </section>
  );
}
