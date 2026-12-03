import { useEffect, useState } from 'react';
import { changeGroupTeacher, type Group } from '../data/groups';
import { listAssignable, type Person } from '../data/people';
import { groupCode } from '../lib/format';
import { toSpanishError } from '../lib/errors';
import Dialog from '../ui/Dialog';

export default function ChangeTeacherDialog({ group, onClose, onChanged }: { group: Group; onClose: () => void; onChanged: () => void }) {
  const [people, setPeople] = useState<(Person & { role: string })[]>([]);
  const [target, setTarget] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listAssignable().then((p) => setPeople(p.filter((x) => x.id !== group.teacherId))).catch((e) => setError(toSpanishError(e)));
  }, [group.teacherId]);

  const chosen = people.find((p) => p.id === target);

  async function confirm() {
    if (!chosen) return;
    setBusy(true);
    try {
      await changeGroupTeacher(group.id, chosen.id);
      onChanged();
      onClose();
    } catch (e) {
      setError(toSpanishError(e));
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Cambiar el profesor de ${groupCode(group.level, group.number)}`} onClose={onClose}>
      <p className="muted">{group.name} · ahora lo lleva {group.teacherName}</p>
      <label className="field"><span>Nuevo responsable</span>
        <select value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value="">Elige un profesor…</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>{p.fullName}{p.role === 'admin' ? ' (administrador)' : ''}</option>
          ))}
        </select>
      </label>
      {chosen && <p className="banner">El grupo pasará entero a {chosen.fullName}. {group.teacherName} dejará de verlo.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={onClose}>Cancelar</button>
        <button type="button" className="btn btn-primary" disabled={!chosen || busy} onClick={confirm}>Cambiar profesor</button>
      </div>
    </Dialog>
  );
}
