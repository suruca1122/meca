import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { deleteText, listTexts, type CustomText } from '../data/texts';
import { formatDate } from '../lib/format';
import { toSpanishError } from '../lib/errors';
import AppShell from '../ui/AppShell';
import Dialog from '../ui/Dialog';
import TextDialog from './TextDialog';

export function usageLabel(t: Pick<CustomText, 'forPractice' | 'forExam'>): string {
  if (t.forPractice && t.forExam) return 'Práctica y examen';
  return t.forExam ? 'Examen' : 'Práctica';
}

export default function TextsPage() {
  const { profile } = useAuth();
  const [texts, setTexts] = useState<CustomText[] | null>(null);
  const [editing, setEditing] = useState<CustomText | 'new' | null>(null);
  const [deleting, setDeleting] = useState<CustomText | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setTexts(await listTexts());
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteText(deleting.id);
      setDeleting(null);
      void load();
    } catch (e) {
      setError(toSpanishError(e));
      setDeleting(null);
    }
  }

  const mine = (texts ?? []).filter((t) => t.ownerId === profile?.id);
  const others = (texts ?? []).filter((t) => t.ownerId !== profile?.id && t.shared);

  return (
    <AppShell>
      <p><Link to="/profesor">← Mis grupos</Link></p>
      {error && <p role="alert" className="error">{error}</p>}
      <section className="card stack">
        <div className="section-head">
          <h1>Mis textos</h1>
          <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>+ Nuevo texto</button>
        </div>
        {texts === null ? <p className="loading">Cargando…</p> : mine.length === 0 ? (
          <p className="muted">Aún no tienes textos. Crea uno para que tus alumnos lo practiquen.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Título</th><th>Uso</th><th>Compartido</th><th>Fecha</th><th><span className="sr-only">Acciones</span></th></tr></thead>
              <tbody>
                {mine.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.title}</strong></td>
                    <td>{usageLabel(t)}</td>
                    <td>{t.shared ? 'Sí' : 'No'}</td>
                    <td>{formatDate(t.updatedAt)}</td>
                    <td>
                      <div className="dialog-actions" style={{ justifyContent: 'flex-start' }}>
                        <button type="button" className="btn" onClick={() => setEditing(t)}>Editar</button>
                        <button type="button" className="btn btn-danger" onClick={() => setDeleting(t)}>Borrar</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card stack">
        <h2>Compartidos por otros profesores</h2>
        {others.length === 0 ? <p className="muted">Nadie ha compartido textos todavía.</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Título</th><th>Autor</th><th>Uso</th><th>Fecha</th></tr></thead>
              <tbody>
                {others.map((t) => (
                  <tr key={t.id}><td>{t.title}</td><td>{t.ownerName || '—'}</td><td>{usageLabel(t)}</td><td>{formatDate(t.updatedAt)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing && (
        <TextDialog
          text={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); void load(); }}
        />
      )}
      {deleting && (
        <Dialog title="Borrar texto" onClose={() => setDeleting(null)}>
          <p>{`¿Borrar el texto "${deleting.title}"? Las prácticas ya hechas se conservan.`}</p>
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setDeleting(null)}>Cancelar</button>
            <button type="button" className="btn btn-danger" onClick={confirmDelete}>Borrar</button>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}
