import { useState } from 'react';
import { setGroupUnlock as setGroupUnlockApi } from '../data/practice';
import type { Group } from '../data/groups';
import { toSpanishError } from '../lib/errors';
import { groupCode } from '../lib/format';
import { LESSONS } from '../practice/lessons';
import Dialog from '../ui/Dialog';

type Props = {
  group: Group;
  /** Hasta qué lección tiene abierto ya el grupo (1 si nada). */
  current: number;
  setGroupUnlock?: (groupId: string, upTo: number) => Promise<void>;
  onClose: () => void;
  onDone: () => void;
};

/** «Abrir bloques al grupo»: abre lecciones a todos sus alumnos, también a los que lleguen después. Nunca cierra. */
export default function GroupUnlockDialog({ group, current, setGroupUnlock = setGroupUnlockApi, onClose, onDone }: Props) {
  const options = LESSONS.filter((l) => l.number > Math.max(1, current));
  const [upTo, setUpTo] = useState(options[0]?.number ?? 20);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const now = LESSONS[Math.min(LESSONS.length, Math.max(1, current)) - 1];

  async function open() {
    setBusy(true);
    setError(null);
    try {
      await setGroupUnlock(group.id, upTo);
      onDone();
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Abrir bloques al grupo ${groupCode(group.level, group.number)}`} onClose={onClose}>
      <p>{`Ahora el grupo tiene abierto hasta: ${now.number} · ${now.title}`}</p>
      {options.length === 0 ? <p className="muted">El grupo ya tiene abiertos todos los bloques.</p> : (
        <>
          <label className="field"><span>Abrir hasta el bloque</span>
            <select value={upTo} onChange={(e) => setUpTo(Number(e.target.value))}>
              {options.map((l) => <option key={l.number} value={l.number}>{`${l.number} · ${l.title}`}</option>)}
            </select>
          </label>
          <p className="muted small">Todos los alumnos del grupo, también los que se den de alta después, podrán practicar esos bloques sin superar los anteriores. No cuentan como superados.</p>
        </>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={onClose}>{options.length ? 'Cancelar' : 'Cerrar'}</button>
        {options.length > 0 && <button type="button" className="btn btn-primary" disabled={busy} onClick={open}>Abrir</button>}
      </div>
    </Dialog>
  );
}
