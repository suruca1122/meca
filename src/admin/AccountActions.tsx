import { useState, type FormEvent } from 'react';
import { renameAccount, resetPassword, setActive, type Person } from '../data/people';
import { NAME_PRIVACY_TEXT, nameWarning } from '../lib/names';
import { toSpanishError } from '../lib/errors';
import Dialog from '../ui/Dialog';
import PasswordReveal from '../ui/PasswordReveal';

type Props = {
  person: Person; onChanged: () => void;
  /** Alumno (por defecto) o profesor: a los alumnos se les recuerda la protección de datos al cambiar el nombre. */
  kind?: 'student' | 'teacher';
  rename?: (userId: string, fullName: string) => Promise<void>;
};

/** Cambiar nombre, restablecer clave y dar de baja / reactivar, con confirmación. Sirve para profesores y alumnos. */
export default function AccountActions({ person, onChanged, kind = 'student', rename = renameAccount }: Props) {
  const [naming, setNaming] = useState<string | null>(null);
  const [reveal, setReveal] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<'reset' | 'active' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await rename(person.id, naming!.trim());
      setNaming(null);
      onChanged();
    } catch (err) {
      setError(toSpanishError(err));
    } finally {
      setBusy(false);
    }
  }

  async function run() {
    setBusy(true);
    setError(null);
    try {
      if (confirming === 'reset') {
        setReveal(await resetPassword(person.id));
      } else {
        await setActive(person.id, !person.active);
        onChanged();
      }
      setConfirming(null);
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="dialog-actions" style={{ justifyContent: 'flex-start' }}>
        <button type="button" className="btn" onClick={() => { setError(null); setNaming(person.fullName); }}>Cambiar nombre</button>
        <button type="button" className="btn" onClick={() => setConfirming('reset')}>Restablecer clave</button>
        <button type="button" className={person.active ? 'btn btn-danger' : 'btn'} onClick={() => setConfirming('active')}>
          {person.active ? 'Dar de baja' : 'Reactivar'}
        </button>
      </div>
      {error && !confirming && naming === null && <p role="alert" className="error">{error}</p>}
      {confirming && (
        <Dialog title={confirming === 'reset' ? 'Restablecer clave' : person.active ? 'Dar de baja' : 'Reactivar'} onClose={() => setConfirming(null)}>
          <p>
            {confirming === 'reset'
              ? `Se generará una clave nueva para ${person.fullName}. La anterior dejará de funcionar.`
              : person.active
                ? `${person.fullName} no podrá entrar. No se borra nada: se puede reactivar cuando quieras.`
                : `${person.fullName} podrá volver a entrar con su clave.`}
          </p>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setConfirming(null)}>Cancelar</button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={run}>Confirmar</button>
          </div>
        </Dialog>
      )}
      {naming !== null && (
        <Dialog title="Cambiar nombre" onClose={() => setNaming(null)}>
          <form className="dialog-body" onSubmit={saveName}>
            {kind === 'student' && <p className="banner small" style={{ fontWeight: 400 }}>{NAME_PRIVACY_TEXT}</p>}
            <label className="field"><span>Nombre</span>
              <input value={naming} onChange={(e) => setNaming(e.target.value)} required maxLength={120} />
            </label>
            {kind === 'student' && nameWarning(naming, []) && <p role="status" className="small warn-text">{nameWarning(naming, [])}</p>}
            <p className="muted small">{`El usuario para entrar (${person.username}) no cambia.`}</p>
            {error && <p role="alert" className="error">{error}</p>}
            <div className="dialog-actions">
              <button type="button" className="btn" onClick={() => setNaming(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={busy || !naming.trim()}>Guardar</button>
            </div>
          </form>
        </Dialog>
      )}
      {reveal && (
        <Dialog title="Clave nueva" onClose={() => setReveal(null)}>
          <PasswordReveal username={person.username} password={reveal} fullName={person.fullName} />
          <div className="dialog-actions"><button type="button" className="btn btn-primary" onClick={() => setReveal(null)}>Hecho</button></div>
        </Dialog>
      )}
    </>
  );
}
