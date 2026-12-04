import { useEffect, useState } from 'react';
import type { Achievement } from '../motivation/celebrate';
import { playApplause } from './applause';
import Dialog from './Dialog';

const KEY = 'meca.applause';
const COLORS = ['#3B5BDB', '#F08C00', '#2F9E44', '#E03131', '#FAB005', '#7048E8'];

/** Celebración con confeti y aplausos (que se pueden quitar). Sin movimiento si el sistema lo pide. */
export default function Celebration({ achievements, onClose, applause = playApplause }: { achievements: Achievement[]; onClose: () => void; applause?: () => void }) {
  const [sound, setSound] = useState(() => localStorage.getItem(KEY) !== '0');
  useEffect(() => {
    if (localStorage.getItem(KEY) !== '0') applause();
  }, [applause]);
  function toggle(on: boolean) {
    setSound(on);
    localStorage.setItem(KEY, on ? '1' : '0');
  }
  return (
    <>
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 40 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 37) % 100}%`, background: COLORS[i % COLORS.length], animationDelay: `${(i % 10) * 0.12}s` }} />
        ))}
      </div>
      <Dialog title="¡Enhorabuena!" onClose={onClose}>
        <ul className="plain-list stack celebration-list">
          {achievements.map((a) => <li key={a.text} className={`celebration-${a.kind}`}>{a.text}</li>)}
        </ul>
        <label className="row small" style={{ gap: 6 }}>
          <input type="checkbox" checked={sound} onChange={(e) => toggle(e.target.checked)} /> Sonido de aplausos
        </label>
        <div className="dialog-actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>Seguir</button>
        </div>
      </Dialog>
    </>
  );
}
