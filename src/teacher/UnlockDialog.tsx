import { useState } from 'react';
import { setUnlock as setUnlockApi } from '../data/practice';
import { toSpanishError } from '../lib/errors';
import { LESSONS } from '../practice/lessons';
import Dialog from '../ui/Dialog';

type Props = {
  studentId: string;
  studentName: string;
  current: number;
  setUnlock?: (studentId: string, upTo: number) => Promise<void>;
  onClose: () => void;
  onDone: () => void;
};

export default function UnlockDialog({ studentId, studentName, current, setUnlock = setUnlockApi, onClose, onDone }: Props) {
  const [upTo, setUpTo] = useState(Math.min(20, Math.max(2, current + 1)));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    setError(null);
    try {
      await setUnlock(studentId, upTo);
      onDone();
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Abrir lecciones a ${studentName}`} onClose={onClose}>
      <label className="field"><span>Abrir hasta la lección</span>
        <select value={upTo} onChange={(e) => setUpTo(Number(e.target.value))}>
          {LESSONS.slice(1).map((l) => <option key={l.number} value={l.number}>{`${l.number} · ${l.title}`}</option>)}
        </select>
      </label>
      <p className="muted small">El alumno podrá practicar esas lecciones. No cuenta como superadas.</p>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={onClose}>Cancelar</button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={open}>Abrir</button>
      </div>
    </Dialog>
  );
}
