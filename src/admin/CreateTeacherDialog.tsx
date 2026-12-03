import { useState, type FormEvent } from 'react';
import { USERNAME_RULE_TEXT } from '@shared/accounts';
import { createAccount, freeUsername as freeUsernameRpc, type NewAccount } from '../data/people';
import { useSuggestedUsername } from '../ui/useSuggestedUsername';
import { toSpanishError } from '../lib/errors';
import Dialog from '../ui/Dialog';
import PasswordReveal from '../ui/PasswordReveal';

type Props = {
  onClose: () => void;
  onCreated: () => void;
  freeUsername?: (base: string) => Promise<string>;
  create?: (input: NewAccount) => Promise<{ userId: string; username: string; password: string }>;
};

export default function CreateTeacherDialog({ onClose, onCreated, freeUsername = freeUsernameRpc, create = createAccount }: Props) {
  const [fullName, setFullName] = useState('');
  const [touched, setTouched] = useState(false);
  const [username, setUsername] = useSuggestedUsername(fullName, touched, freeUsername);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ username: string; password: string } | null>(null);


  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const r = await create({ role: 'teacher', fullName, username, password: password || undefined });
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
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={120} />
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
