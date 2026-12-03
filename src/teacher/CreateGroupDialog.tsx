import { useState, type FormEvent } from 'react';
import { createGroup, type Group } from '../data/groups';
import { LEVELS, levelName, type Level } from '../lib/format';
import { toSpanishError } from '../lib/errors';
import Dialog from '../ui/Dialog';

export default function CreateGroupDialog({ teacherId, onClose, onCreated }: { teacherId: string; onClose: () => void; onCreated: (g: Group) => void }) {
  const [level, setLevel] = useState<Level | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!level) return setError('Elige el nivel del grupo');
    setBusy(true);
    setError(null);
    try {
      onCreated(await createGroup({ level, name, teacherId }));
    } catch (err) {
      setError(toSpanishError(err));
      setBusy(false);
    }
  }

  return (
    <Dialog title="Crear grupo" onClose={onClose}>
      <form className="dialog-body" onSubmit={submit}>
        <div className="field">
          <span id="level-label">Nivel</span>
          <div role="group" aria-labelledby="level-label" className="segmented">
            {LEVELS.map((l) => (
              <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}>{levelName(l)}</button>
            ))}
          </div>
        </div>
        <div className="field"><label className="field"><span>Nombre del grupo</span>
            <input aria-describedby="hint-nombredelgru" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="Por ejemplo: 1º GM Gestión Administrativa" />
          </label>
          <span id="hint-nombredelgru" className="hint">El número (Básica 1, Medio 2…) se asigna solo.</span></div>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>Crear grupo</button>
        </div>
      </form>
    </Dialog>
  );
}
