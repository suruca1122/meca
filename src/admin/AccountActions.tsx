import { useState } from 'react';
import { resetPassword, setActive, type Person } from '../data/people';
import { toSpanishError } from '../lib/errors';
import Dialog from '../ui/Dialog';
import PasswordReveal from '../ui/PasswordReveal';

/** Restablecer clave y dar de baja / reactivar, con confirmación. Sirve para profesores y alumnos. */
export default function AccountActions({ person, onChanged }: { person: Person; onChanged: () => void }) {
  const [reveal, setReveal] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<'reset' | 'active' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
        <button type="button" className="btn" onClick={() => setConfirming('reset')}>Restablecer clave</button>
        <button type="button" className={person.active ? 'btn btn-danger' : 'btn'} onClick={() => setConfirming('active')}>
          {person.active ? 'Dar de baja' : 'Reactivar'}
        </button>
      </div>
      {error && !confirming && <p role="alert" className="error">{error}</p>}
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
      {reveal && (
        <Dialog title="Clave nueva" onClose={() => setReveal(null)}>
          <PasswordReveal username={person.username} password={reveal} fullName={person.fullName} />
          <div className="dialog-actions"><button type="button" className="btn btn-primary" onClick={() => setReveal(null)}>Hecho</button></div>
        </Dialog>
      )}
    </>
  );
}
