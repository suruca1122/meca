import { useEffect, useState, type FormEvent } from 'react';
import { USERNAME_RULE_TEXT } from '@shared/accounts';
import { useSuggestedUsername } from '../ui/useSuggestedUsername';
import { createAccount, freeUsername as freeUsernameRpc, listStudents, type NewAccount } from '../data/people';
import { toSpanishError } from '../lib/errors';
import { NAME_PRIVACY_TEXT, nameWarning } from '../lib/names';
import Dialog from '../ui/Dialog';
import PasswordReveal from '../ui/PasswordReveal';

type Props = {
  groupId: string;
  /** Nombres de los alumnos que ya hay en el grupo, para avisar si se repite uno. Sin ellos, se cargan. */
  existingNames?: string[];
  freeUsername?: (base: string) => Promise<string>;
  create?: (input: NewAccount) => Promise<{ userId: string; username: string; password: string }>;
  onClose: () => void;
  onCreated: () => void;
};

export default function AddStudentDialog({ groupId, existingNames: given, freeUsername = freeUsernameRpc, create = createAccount, onClose, onCreated }: Props) {
  const [fullName, setFullName] = useState('');
  const [touched, setTouched] = useState(false);
  const [username, setUsername] = useSuggestedUsername(fullName, touched, freeUsername);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ username: string; password: string } | null>(null);
  const [loaded, setLoaded] = useState<string[]>([]);
  useEffect(() => {
    if (given) return;
    listStudents(groupId).then((ss) => setLoaded(ss.map((x) => x.fullName)), () => {});
  }, [given, groupId]);
  const warning = nameWarning(fullName, given ?? loaded);


  function onName(v: string) {
    setFullName(v);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const r = await create({ role: 'student', fullName: fullName.trim(), username, groupId });
      setDone({ username: r.username, password: r.password });
      onCreated();
    } catch (err) {
      setError(toSpanishError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={done ? 'Alumno dado de alta' : 'Añadir alumno'} onClose={onClose}>
      {done ? (
        <>
          <PasswordReveal username={done.username} password={done.password} fullName={fullName} />
          <div className="dialog-actions"><button type="button" className="btn btn-primary" onClick={onClose}>Hecho</button></div>
        </>
      ) : (
        <form className="dialog-body" onSubmit={submit}>
          <p className="banner small" style={{ fontWeight: 400 }}>{NAME_PRIVACY_TEXT}</p>
          <label className="field"><span>Nombre</span>
            <input value={fullName} onChange={(e) => onName(e.target.value)} required maxLength={120} placeholder="Lucía" />
          </label>
          {warning && <p role="status" className="small warn-text">{warning}</p>}
          <div className="field"><label className="field"><span>Usuario</span>
            <input aria-describedby="hint-usuario" value={username} onChange={(e) => { setTouched(true); setUsername(e.target.value); }} required />
          </label>
          <span id="hint-usuario" className="hint">{USERNAME_RULE_TEXT}</span></div>
          <p className="muted small">La clave se genera sola y se muestra al terminar.</p>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>Dar de alta</button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
