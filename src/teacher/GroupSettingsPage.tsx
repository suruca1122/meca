import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getGroup, type Group } from '../data/groups';
import { getGroupSettings, saveGroupSettings, type Comparison, type GroupSettings } from '../data/motivation';
import { toSpanishError } from '../lib/errors';
import AppShell from '../ui/AppShell';

type Loaded = { group: Group; settings: GroupSettings };

async function defaultLoad(groupId: string): Promise<Loaded> {
  const [group, settings] = await Promise.all([getGroup(groupId), getGroupSettings(groupId)]);
  if (!group) throw new Error('Ese grupo no existe o no es tuyo');
  return { group, settings };
}

const OPTIONS: [Comparison, string, string][] = [
  ['none', 'Sin comparación', 'Cada alumno solo ve lo suyo.'],
  ['ppm', 'Ranking de PPM', 'Ordena por la mejor marca de la evaluación: premia a los más rápidos.'],
  ['improvement', 'Ranking de mejora semanal (recomendado)', 'Ordena por cuánto ha mejorado cada uno esta semana: todos pueden ganar.'],
];

/** Ajustes del grupo: tipo de comparación entre alumnos y coches de compañeros en la carrera. */
export default function GroupSettingsPage({ load = defaultLoad, save = saveGroupSettings }: { load?: (groupId: string) => Promise<Loaded>; save?: typeof saveGroupSettings }) {
  const { groupId = '' } = useParams();
  const [data, setData] = useState<Loaded | null>(null);
  const [draft, setDraft] = useState<GroupSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load(groupId).then((d) => { setData(d); setDraft(d.settings); }, (e) => setError(toSpanishError(e)));
  }, [groupId, load]);

  async function onSave() {
    if (!draft) return;
    setBusy(true); setError(null); setNotice(null);
    try {
      await save(groupId, draft);
      setNotice('Ajustes guardados.');
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      {error && <p role="alert" className="error">{error}</p>}
      {!data || !draft ? (!error && <p className="loading">Cargando…</p>) : (
        <div className="stack" style={{ gap: 20, maxWidth: 720 }}>
          <div>
            <Link to={`/profesor/${data.group.id}`} className="small">{`← ${data.group.name}`}</Link>
            <h1 style={{ marginTop: 4 }}>Ajustes del grupo</h1>
          </div>
          <section className="card stack">
            <fieldset className="stack" style={{ border: 0, padding: 0, gap: 10 }}>
              <legend><h2>Comparación entre alumnos</h2></legend>
              {OPTIONS.map(([value, label, help]) => (
                <label key={value} className="radio-row">
                  <input type="radio" name="comparison" value={value} aria-label={label} checked={draft.comparison === value}
                    onChange={() => setDraft({ ...draft, comparison: value })} />
                  <span><strong>{label}</strong><br /><span className="muted small">{help}</span></span>
                </label>
              ))}
            </fieldset>
            <label className="radio-row">
              <input type="checkbox" checked={draft.showCars} onChange={(e) => setDraft({ ...draft, showCars: e.target.checked })} />
              <span>Mostrar los coches de los compañeros en la carrera</span>
            </label>
            <p className="muted small">Los compañeros aparecen con su nombre y la inicial del apellido. Nada de esto cuenta para la nota.</p>
            {notice && <p role="status" className="ok">{notice}</p>}
            <div><button type="button" className="btn btn-primary" disabled={busy} onClick={onSave}>Guardar</button></div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
