import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { createCompetition, listCompetitions, type Competition } from '../data/competitions';
import { toSpanishError } from '../lib/errors';
import AppShell from '../ui/AppShell';
import Dialog from '../ui/Dialog';

type Props = { list?: () => Promise<Competition[]>; create?: (name: string) => Promise<Competition> };

/** Lista de competiciones (diseño 2026-12-11-competicion). */
export default function CompetitionsPage({ list = listCompetitions, create = createCompetition }: Props) {
  const navigate = useNavigate();
  const teacherMode = useAuth().profile?.role === 'teacher';
  const base = teacherMode ? '/profesor/competiciones' : '/admin/competiciones';
  const [items, setItems] = useState<Competition[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    list().then(setItems).catch((e) => setError(toSpanishError(e)));
  }, [list]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const c = await create(name.trim());
      navigate(`${base}/${c.id}`);
    } catch (err) {
      setError(toSpanishError(err));
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="stack" style={{ gap: 20 }}>
        {teacherMode ? <Link to="/profesor">← Mi zona</Link> : <Link to="/admin">← Administración</Link>}
        <div className="section-head">
          <h1>Competiciones</h1>
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>+ Nueva competición</button>
        </div>
        <p className="muted">{teacherMode
          ? 'Carreras de mecanografía entre el alumnado de tus grupos, con una o varias rondas y una pantalla para proyectar. No cuentan para la nota.'
          : 'Competiciones de mecanografía entre grupos y centros, con una o varias rondas y una pantalla para el público. No cuentan para la nota.'}</p>
        {error && <p role="alert" className="error">{error}</p>}
        <section className="card">
          {items === null ? <p className="loading">Cargando…</p> : items.length === 0 ? <p className="muted">Todavía no hay competiciones.</p> : (
            <ul className="plain-list stack" style={{ gap: 8 }}>
              {items.map((c) => (
                <li key={c.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <span><Link to={`${base}/${c.id}`}>{c.name}</Link>
                    {!teacherMode && c.createdByName && <span className="muted small"> · <span>{`creada por ${c.createdByName}`}</span></span>}</span>
                  <span className={`tag ${c.finishedAt ? '' : 'ok'}`}>{c.finishedAt ? 'Terminada' : 'Abierta'}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {creating && (
        <Dialog title="Nueva competición" onClose={() => setCreating(false)}>
          <form className="stack" onSubmit={submit}>
            <label className="field"><span>Nombre</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
            </label>
            <div className="dialog-actions">
              <button type="button" className="btn" onClick={() => setCreating(false)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>Crear</button>
            </div>
          </form>
        </Dialog>
      )}
    </AppShell>
  );
}
