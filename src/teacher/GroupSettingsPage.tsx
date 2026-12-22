import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { defaultConfig } from '@shared/grade';
import { listEvaluations } from '../data/grading';
import { getGroup, type Group } from '../data/groups';
import { getGroupSettings, saveGroupSettings, type Comparison, type GroupSettings } from '../data/motivation';
import { toSpanishError } from '../lib/errors';
import { todayInMadrid } from '../lib/madrid';
import { currentEvaluation } from '../practice/estimate';
import AppShell from '../ui/AppShell';

/** `gradeFive`: PPM del 5 en la evaluación en curso del grupo (la velocidad mínima por defecto). */
type Loaded = { group: Group; settings: GroupSettings; gradeFive: number };

async function defaultLoad(groupId: string): Promise<Loaded> {
  const [group, settings, evaluations] = await Promise.all([getGroup(groupId), getGroupSettings(groupId), listEvaluations(groupId)]);
  if (!group) throw new Error('Ese grupo no existe o no es tuyo');
  const ev = currentEvaluation(evaluations, todayInMadrid());
  return { group, settings, gradeFive: (ev?.config ?? defaultConfig(group.level, 1)).minPpm[4] };
}

type SpeedMode = 'five' | 'fixed' | 'none';
const speedModeOf = (v: number | null): SpeedMode => (v === null ? 'five' : v === 0 ? 'none' : 'fixed');

const OPTIONS: [Comparison, string, string][] = [
  ['none', 'Sin comparación', 'Cada estudiante solo ve lo suyo.'],
  ['ppm', 'Ranking de PPM', 'Ordena por la mejor marca de la evaluación: premia a los más rápidos.'],
  ['improvement', 'Ranking de mejora semanal (recomendado)', 'Ordena por cuánto ha mejorado cada uno esta semana: cualquiera puede ganar.'],
];

/** Ajustes del grupo: tipo de comparación entre alumnos y coches de compañeros en la carrera. */
export default function GroupSettingsPage({ load = defaultLoad, save = saveGroupSettings }: { load?: (groupId: string) => Promise<Loaded>; save?: typeof saveGroupSettings }) {
  const { groupId = '' } = useParams();
  const [data, setData] = useState<Loaded | null>(null);
  const [draft, setDraft] = useState<GroupSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [minText, setMinText] = useState('');
  const [speedMode, setSpeedMode] = useState<SpeedMode>('five');
  const [speedText, setSpeedText] = useState('');

  useEffect(() => {
    load(groupId).then((d) => {
      setData(d); setDraft(d.settings); setMinText(String(Math.round(d.settings.minAccuracy * 100)));
      setSpeedMode(speedModeOf(d.settings.lessonMinPpm));
      setSpeedText(String(d.settings.lessonMinPpm || d.gradeFive));
    }, (e) => setError(toSpanishError(e)));
  }, [groupId, load]);

  async function onSave() {
    if (!draft) return;
    setError(null); setNotice(null);
    const min = Number(minText);
    if (!Number.isInteger(min) || min < 80 || min > 98) {
      setError('La precisión mínima tiene que estar entre el 80 % y el 98 %.');
      return;
    }
    const speed = Number(speedText);
    if (speedMode === 'fixed' && (!Number.isInteger(speed) || speed < 10 || speed > 400)) {
      setError('La velocidad mínima tiene que estar entre 10 y 400 PPM.');
      return;
    }
    const lessonMinPpm = speedMode === 'five' ? null : speedMode === 'none' ? 0 : speed;
    setBusy(true);
    try {
      await save(groupId, { ...draft, minAccuracy: min / 100, lessonMinPpm });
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
              <legend><h2>Comparación en la clase</h2></legend>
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
              <span>Mostrar los coches del resto de la clase en la carrera</span>
            </label>
            <p className="muted small">El resto de la clase aparece con su nombre y la inicial del apellido. Nada de esto cuenta para la nota.</p>
          </section>
          <section className="card stack">
            <h2>Precisión mínima</h2>
            <label className="field" style={{ maxWidth: 220 }}>
              <span>Precisión mínima (%)</span>
              <input type="number" min={80} max={98} step={1} value={minText} onChange={(e) => setMinText(e.target.value)} />
            </label>
            <p className="muted small">
              Con menos precisión, la práctica no supera el ejercicio y no cuenta para las PPM, la carrera, el ranking, los trofeos,
              la XP ni los objetivos. El profesorado la sigue viendo en el historial. Por defecto, 90 %.
            </p>
            <p className="small warn-text">Subir el mínimo puede quitar trofeos y récords ya conseguidos, porque se vuelven a calcular con el nuevo valor.</p>
          </section>
          <section className="card stack">
            <fieldset className="stack" style={{ border: 0, padding: 0, gap: 10 }}>
              <legend><h2>Velocidad mínima para superar ejercicios</h2></legend>
              <label className="radio-row">
                <input type="radio" name="speed" checked={speedMode === 'five'} onChange={() => setSpeedMode('five')} aria-label={`La del 5 de la evaluación (${data.gradeFive} PPM)`} />
                <span><strong>{`La del 5 de la evaluación (${data.gradeFive} PPM)`}</strong><br />
                  <span className="muted small">Cambia sola con cada evaluación. Lo superado en una evaluación no se pierde al pasar a la siguiente.</span></span>
              </label>
              <label className="radio-row">
                <input type="radio" name="speed" checked={speedMode === 'fixed'} onChange={() => setSpeedMode('fixed')} aria-label="Un número fijo" />
                <span><strong>Un número fijo</strong></span>
              </label>
              {speedMode === 'fixed' && (
                <label className="field" style={{ maxWidth: 220, marginLeft: 28 }}>
                  <span>PPM mínimas</span>
                  <input type="number" min={10} max={400} step={1} value={speedText} onChange={(e) => setSpeedText(e.target.value)} />
                </label>
              )}
              <label className="radio-row">
                <input type="radio" name="speed" checked={speedMode === 'none'} onChange={() => setSpeedMode('none')} aria-label="Sin mínimo" />
                <span><strong>Sin mínimo</strong><br /><span className="muted small">Basta con la precisión, como antes.</span></span>
              </label>
            </fieldset>
            <p className="muted small">
              Solo sirve para superar los ejercicios de las lecciones. Una práctica más lenta sigue contando para la XP, la racha,
              los trofeos y las estadísticas. Lo que el alumnado ya tenía superado antes de este ajuste se respeta.
            </p>
            {notice && <p role="status" className="ok">{notice}</p>}
            <div><button type="button" className="btn btn-primary" disabled={busy} onClick={onSave}>Guardar</button></div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
