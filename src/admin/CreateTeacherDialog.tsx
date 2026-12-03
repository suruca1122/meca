import { useState, type FormEvent } from 'react';
import { suggestUsername, USERNAME_RULE_TEXT } from '@shared/accounts';
import { createAccount } from '../data/people';
import { toSpanishError } from '../lib/errors';
import Dialog from '../ui/Dialog';
import PasswordReveal from '../ui/PasswordReveal';

export default function CreateTeacherDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [touched, setTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ username: string; password: string } | null>(null);

  function onName(v: string) {
    setFullName(v);
    if (!touched) setUsername(suggestUsername(v, new Set()));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const r = await createAccount({ role: 'teacher', fullName, username, password: password || undefined });
      setDone({ username: r.username, password: r.password });
      onCreated();
    } catch (err) {
      setError(toSpanishError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={done ? 'Profesor dado de alta' : 'Dar de alta profesor'} onClose={onClose}>
      {done ? (
        <>
          <PasswordReveal username={done.username} password={done.password} fullName={fullName} />
          <div className="dialog-actions"><button type="button" className="btn btn-primary" onClick={onClose}>Hecho</button></div>
        </>
      ) : (
        <form className="dialog-body" onSubmit={submit}>
          <label className="field"><span>Nombre y apellidos</span>
            <input value={fullName} onChange={(e) => onName(e.target.value)} required maxLength={120} />
          </label>
          <div className="field"><label className="field"><span>Usuario</span>
            <input aria-describedby="hint-usuario" value={username} onChange={(e) => { setTouched(true); setUsername(e.target.value); }} required />
          </label>
          <span id="hint-usuario" className="hint">{USERNAME_RULE_TEXT}</span></div>
          <div className="field"><label className="field"><span>Clave (opcional)</span>
            <input aria-describedby="hint-claveopciona" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} />
          </label>
          <span id="hint-claveopciona" className="hint">Si la dejas vacía, se genera una.</span></div>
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
