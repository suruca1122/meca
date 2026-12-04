import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { formatGrade, progressionWarnings, type EvalMethod, type GradeConfig } from '@shared/grade';
import { getGroup, type Group } from '../data/groups';
import { listEvaluations, resetEvaluation, saveEvaluationConfig, type EvaluationConfig } from '../data/grading';
import { toSpanishError } from '../lib/errors';
import { todayInMadrid } from '../lib/madrid';
import { currentEvaluation } from '../practice/estimate';
import AppShell from '../ui/AppShell';
import Dialog from '../ui/Dialog';
import GradeSimulator from './GradeSimulator';
import GradeTable, { type GradeDraft } from './GradeTable';

export const METHOD_NAMES: Record<EvalMethod, string> = {
  mean: 'Media', best: 'Mejor nota', last: 'Última nota', weighted: 'Media ponderada',
};

type Draft = GradeDraft & { penalty: string; method: EvalMethod };

const toDraft = (e: EvaluationConfig): Draft => ({
  minPpm: e.config.minPpm.map(String), allowedErrors: e.config.allowedErrors.map(String),
  penalty: formatGrade(e.config.penalty), method: e.method,
});

/** Convierte el borrador en una tabla, o null si algún valor no es un número válido. */
function parse(d: Draft): GradeConfig | null {
  const ints = (xs: string[], min: number, max: number) => {
    const v = xs.map((x) => Number(x.trim()));
    return v.every((n) => x(n) && n >= min && n <= max) ? v : null;
  };
  const x = (n: number) => Number.isInteger(n);
  const minPpm = ints(d.minPpm, 1, 1500);
  const allowedErrors = ints(d.allowedErrors, 0, 100);
  const penalty = Number(d.penalty.trim().replace(',', '.'));
  if (!minPpm || !allowedErrors || d.penalty.trim() === '' || !Number.isFinite(penalty) || penalty < 0 || penalty > 10) return null;
  return { minPpm, allowedErrors, penalty };
}

type Loaded = { group: Group; evaluations: EvaluationConfig[] };

async function defaultLoad(groupId: string): Promise<Loaded> {
  const [group, evaluations] = await Promise.all([getGroup(groupId), listEvaluations(groupId)]);
  if (!group) throw new Error('Ese grupo no existe o no es tuyo');
  return { group, evaluations };
}

export type ExtrasProps = { group: Group; evaluation: EvaluationConfig; method: EvalMethod };

type Props = {
  load?: (groupId: string) => Promise<Loaded>;
  save?: typeof saveEvaluationConfig;
  reset?: (id: string) => Promise<void>;
  /** Lo que va debajo de la configuración (exámenes y notas de la evaluación). */
  extras?: (p: ExtrasProps) => ReactNode;
};

export default function GradeConfigPage({ load = defaultLoad, save = saveEvaluationConfig, reset = resetEvaluation, extras }: Props) {
  const { groupId = '' } = useParams();
  const [data, setData] = useState<Loaded | null>(null);
  const [tab, setTab] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [step, setStep] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async (keepTab?: number) => {
    try {
      const d = await load(groupId);
      setData(d);
      const ord = keepTab ?? currentEvaluation(d.evaluations, todayInMadrid())?.ordinal ?? 1;
      setTab(ord);
      const ev = d.evaluations.find((e) => e.ordinal === ord);
      setDraft(ev ? toDraft(ev) : null);
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, [groupId, load]);

  useEffect(() => { void reload(); }, [reload]);

  const evaluation = data?.evaluations.find((e) => e.ordinal === tab);
  const parsed = draft ? parse(draft) : null;
  const warnings = parsed ? progressionWarnings(parsed) : [];

  function choose(ord: number) {
    const ev = data?.evaluations.find((e) => e.ordinal === ord);
    if (!ev) return;
    setTab(ord);
    setDraft(toDraft(ev));
    setNotice(null);
  }

  async function onSave() {
    if (!evaluation || !parsed || !draft) return;
    setBusy(true);
    setError(null);
    try {
      await save(evaluation.id, { config: parsed, method: draft.method });
      setNotice('Configuración guardada');
      setData((d) => d && {
        ...d,
        evaluations: d.evaluations.map((e) => (e.id === evaluation.id ? { ...e, config: parsed, method: draft.method, customized: true } : e)),
      });
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  async function onReset() {
    if (!evaluation) return;
    setBusy(true);
    try {
      await reset(evaluation.id);
      setConfirming(false);
      setNotice('Se han recuperado los valores del centro');
      await reload(evaluation.ordinal);
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      {error && <p role="alert" className="error">{error}</p>}
      {!data || !draft || !evaluation ? (
        !error && <p className="loading">Cargando…</p>
      ) : (
        <div className="stack" style={{ gap: 20 }}>
          <div className="section-head">
            <div>
              <Link to={`/profesor/${data.group.id}`} className="small">{`← ${data.group.name}`}</Link>
              <h1 style={{ marginTop: 4 }}>Configuración de la nota</h1>
            </div>
            <div role="tablist" aria-label="Evaluación" className="segmented">
              {data.evaluations.map((e) => (
                <button key={e.id} type="button" role="tab" aria-selected={e.ordinal === tab} className={e.ordinal === tab ? 'active' : ''}
                  onClick={() => choose(e.ordinal)}>{e.name}</button>
              ))}
            </div>
          </div>

          <div className="config-grid">
            <div className="stack" style={{ gap: 20 }}>
              <section className="card stack" aria-labelledby="h-tabla">
                <div className="section-head">
                  <h2 id="h-tabla">{`Pulsaciones y errores para cada nota · ${evaluation.name}`}</h2>
                  {!evaluation.customized && <span className="tag ok">Con los valores del centro</span>}
                </div>
                <p className="muted small">
                  Entre dos notas, la nota es proporcional a las pulsaciones. Cada nota tiene sus errores sin restar; se aplican los de la nota
                  alcanzada por pulsaciones.
                </p>
                <GradeTable draft={draft} current={step} onChange={(d) => setDraft({ ...draft, ...d })} />
              </section>

              <section className="card row" style={{ gap: 20 }}>
                <div className="field half">
                  <label className="field"><span>Resta por cada error de más</span>
                    <input inputMode="decimal" aria-describedby="hint-resta" value={draft.penalty} onChange={(e) => setDraft({ ...draft, penalty: e.target.value })} />
                  </label>
                  <span id="hint-resta" className="hint">En puntos de nota.</span>
                </div>
                <div className="field half">
                  <label className="field"><span>Nota de la evaluación</span>
                    <select aria-describedby="hint-metodo" value={draft.method} onChange={(e) => setDraft({ ...draft, method: e.target.value as EvalMethod })}>
                      {(Object.keys(METHOD_NAMES) as EvalMethod[]).map((m) => <option key={m} value={m}>{METHOD_NAMES[m]}</option>)}
                    </select>
                  </label>
                  <span id="hint-metodo" className="hint">Cuando hay varios exámenes.</span>
                </div>
              </section>

              {!parsed && <p role="alert" className="error">Revisa la tabla: las PPM van de 1 a 1500, los errores de 0 a 100 y la resta de 0 a 10.</p>}
              {warnings.length > 0 && (
                <div role="status" className="banner warn">
                  <strong>La tabla no es progresiva (puedes guardarla igualmente):</strong>
                  <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
                </div>
              )}
            </div>

            <div className="stack" style={{ gap: 12 }}>
              <GradeSimulator config={parsed} onStep={setStep} />
              {notice && <p className="ok" role="status">{notice}</p>}
              <button type="button" className="btn btn-primary" disabled={!parsed || busy} onClick={onSave}>Guardar configuración</button>
              <button type="button" className="btn" disabled={busy} onClick={() => setConfirming(true)}>Volver a los valores del centro</button>
            </div>
          </div>

          {extras?.({ group: data.group, evaluation, method: draft.method })}
        </div>
      )}
      {confirming && evaluation && (
        <Dialog title="Volver a los valores del centro" onClose={() => setConfirming(false)}>
          <p>{`Se sustituirá la configuración de la ${evaluation.name} por la del centro.`}</p>
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setConfirming(false)}>Cancelar</button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={onReset}>Confirmar</button>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}
