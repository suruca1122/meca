import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { crossWarnings, DEFAULT_MIN_PPM, defaultConfig, progressionWarnings, type GradeConfig, type Level } from '@shared/grade';
import { applyDefaultsToGroups, listDefaults, saveDefaults } from '../data/grading';
import { listGroups, type Group } from '../data/groups';
import { getActiveYear } from '../data/years';
import { toSpanishError } from '../lib/errors';
import { LEVELS, levelName } from '../lib/format';
import AppShell from '../ui/AppShell';
import Dialog from '../ui/Dialog';

type Draft = { evals: { minPpm: string[]; allowedErrors: string[] }[]; penalty: string };

const ORD = ['1ª', '2ª', '3ª'];
const toDraft = (cfgs: GradeConfig[]): Draft => ({
  evals: cfgs.map((c) => ({ minPpm: c.minPpm.map(String), allowedErrors: c.allowedErrors.map(String) })),
  penalty: String(cfgs[0]?.penalty ?? 0.5).replace('.', ','),
});

const int = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : NaN);

/** Convierte el borrador en tablas, o null si algún valor no es válido. */
function parse(d: Draft): GradeConfig[] | null {
  const penalty = Number(d.penalty.replace(',', '.'));
  if (d.penalty.trim() === '' || !Number.isFinite(penalty) || penalty < 0 || penalty > 10) return null;
  const out = d.evals.map((e) => ({ minPpm: e.minPpm.map(int), allowedErrors: e.allowedErrors.map(int), penalty }));
  const ok = out.every((c) => c.minPpm.every((x) => x >= 1 && x <= 1500) && c.allowedErrors.every((x) => x >= 0 && x <= 100));
  return ok ? out : null;
}

async function defaultLoadGroups(): Promise<Group[]> {
  const y = await getActiveYear();
  return y ? listGroups({ schoolYearId: y.id }) : [];
}

type Props = {
  loadDefaults?: (level: Level) => Promise<GradeConfig[]>;
  loadGroups?: () => Promise<Group[]>;
  save?: (level: Level, cfgs: GradeConfig[]) => Promise<void>;
  apply?: (groupIds: string[]) => Promise<void>;
};

/** Valores de la nota del centro, por nivel y evaluación (boceto 7). */
export default function GradeDefaultsPage({ loadDefaults = listDefaults, loadGroups = defaultLoadGroups, save = saveDefaults, apply = applyDefaultsToGroups }: Props) {
  const [level, setLevel] = useState<Level>('basica');
  const [drafts, setDrafts] = useState<Record<Level, Draft> | null>(null);
  const [saved, setSaved] = useState<Record<Level, string> | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [cfgs, gs] = await Promise.all([Promise.all(LEVELS.map((l) => loadDefaults(l))), loadGroups()]);
        const d = Object.fromEntries(LEVELS.map((l, i) => [l, toDraft(cfgs[i])])) as Record<Level, Draft>;
        setDrafts(d);
        setSaved(Object.fromEntries(LEVELS.map((l) => [l, JSON.stringify(d[l])])) as Record<Level, string>);
        setGroups(gs);
        setChecked(new Set(gs.filter((g) => !g.customized).map((g) => g.id)));
      } catch (e) {
        setError(toSpanishError(e));
      }
    })();
  }, [loadDefaults, loadGroups]);

  if (!drafts || !saved) {
    return <AppShell>{error ? <p role="alert" className="error">{error}</p> : <p className="loading">Cargando…</p>}</AppShell>;
  }

  const draft = drafts[level];
  const parsed = parse(draft);
  const dirty = JSON.stringify(draft) !== saved[level];
  const setDraft = (d: Draft) => { setDrafts({ ...drafts, [level]: d }); setNotice(null); };
  const setCell = (ev: number, key: 'minPpm' | 'allowedErrors', i: number, v: string) =>
    setDraft({ ...draft, evals: draft.evals.map((e, j) => (j === ev ? { ...e, [key]: e[key].map((x, k) => (k === i ? v : x)) } : e)) });

  const warnings: string[] = [];
  if (parsed) {
    parsed.forEach((c, i) => progressionWarnings(c).forEach((w) => warnings.push(`${ORD[i]} evaluación: ${w}`)));
    warnings.push(...crossWarnings(parsed.map((cfg, i) => ({ label: `${ORD[i]} evaluación`, cfg }))));
    const li = LEVELS.indexOf(level);
    const neighbours = [LEVELS[li - 1], LEVELS[li + 1]].filter(Boolean) as Level[];
    for (const other of neighbours) {
      const op = parse(drafts[other]);
      if (!op) continue;
      for (let i = 0; i < 3; i++) {
        const rows = [{ level: other, cfg: op[i] }, { level, cfg: parsed[i] }].sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
        warnings.push(...crossWarnings(rows.map((r) => ({ label: `${levelName(r.level)} (${ORD[i]} evaluación)`, cfg: r.cfg }))));
      }
    }
  }

  const levelGroups = groups.filter((g) => g.level === level);
  const selected = levelGroups.filter((g) => checked.has(g.id));

  async function doSave() {
    if (!parsed) return;
    setBusy(true);
    setError(null);
    try {
      await save(level, parsed);
      setSaved({ ...saved!, [level]: JSON.stringify(draft) });
      setNotice('Valores guardados');
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  async function doApply() {
    setBusy(true);
    setError(null);
    try {
      await apply(selected.map((g) => g.id));
      setConfirming(false);
      setGroups(groups.map((g) => (checked.has(g.id) && g.level === level ? { ...g, customized: false } : g)));
      setNotice(`Se han aplicado los valores a ${selected.length} ${selected.length === 1 ? 'grupo' : 'grupos'}`);
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="stack" style={{ gap: 20 }}>
        <div>
          <Link to="/admin" className="small">← Administración</Link>
          <h1 style={{ marginTop: 4 }}>Valores de la nota del centro</h1>
          <p className="muted">Son los valores con los que empieza cada grupo nuevo. El profesor puede cambiarlos para su grupo.</p>
        </div>
        <div className="segmented" role="tablist">
          {LEVELS.map((l) => (
            <button key={l} type="button" role="tab" aria-selected={l === level} onClick={() => { setLevel(l); setNotice(null); }}>{levelName(l)}</button>
          ))}
        </div>

        <section className="card stack">
          <div className="table-wrap">
            <table className="defaults-table">
              <thead><tr><th>Evaluación</th><th>Nota</th>{Array.from({ length: 10 }, (_, i) => <th key={i}>{i + 1}</th>)}</tr></thead>
              <tbody>
                {draft.evals.map((e, ev) => (['minPpm', 'allowedErrors'] as const).map((key) => (
                  <tr key={`${ev}-${key}`}>
                    {key === 'minPpm' && <th rowSpan={2} scope="row">{`${ORD[ev]} evaluación`}</th>}
                    <td className="small muted">{key === 'minPpm' ? 'Pulsaciones/min' : 'Errores sin restar'}</td>
                    {e[key].map((v, i) => (
                      <td key={i}>
                        <input className="cell" inputMode="numeric" value={v}
                          aria-label={`${key === 'minPpm' ? 'Pulsaciones/min' : 'Errores sin restar'} de la nota ${i + 1} en la ${ORD[ev]} evaluación`}
                          onChange={(x) => setCell(ev, key, i, x.target.value)} />
                      </td>
                    ))}
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
          <label className="field" style={{ maxWidth: 260 }}><span>Resta por cada error de más</span>
            <input inputMode="decimal" value={draft.penalty} onChange={(e) => setDraft({ ...draft, penalty: e.target.value })} />
          </label>
          {!parsed && <p className="error">Revisa los valores: las pulsaciones van de 1 a 1500, los errores de 0 a 100 y la resta de 0 a 10.</p>}
          {error && <p role="alert" className="error">{error}</p>}
          {notice && <p className="success">{notice}</p>}
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn" onClick={() => setDraft(toDraft(DEFAULT_MIN_PPM[level].map((_, i) => defaultConfig(level, i + 1))))}>
              Restaurar valores del programa
            </button>
            <button type="button" className="btn btn-primary" disabled={!parsed || busy} onClick={doSave}>Guardar para todo el centro</button>
          </div>
        </section>

        <section className="card stack" aria-label="Progresividad">
          <h2>Progresividad</h2>
          {warnings.length === 0 ? <p className="tag ok">Todo es progresivo</p> : (
            <div role="status" className="banner warn"><ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul></div>
          )}
        </section>

        <section className="card stack" aria-label="Aplicar a grupos que ya existen">
          <h2>Aplicar a grupos que ya existen</h2>
          <p className="muted small">Sustituye la nota de las tres evaluaciones de los grupos marcados por los valores guardados del centro.</p>
          {levelGroups.length === 0 ? <p className="muted">No hay grupos de este nivel en el curso activo.</p> : (
            <table>
              <tbody>
                {levelGroups.map((g) => (
                  <tr key={g.id}>
                    <td>
                      <label>
                        <input type="checkbox" checked={checked.has(g.id)} aria-label={g.name}
                          onChange={() => { const n = new Set(checked); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); setChecked(n); }} />
                        {` ${g.name}`}
                      </label>
                    </td>
                    <td className="muted small">{g.teacherName}</td>
                    <td><span className={`tag ${g.customized ? 'warn' : 'ok'}`}>{g.customized ? 'Cambiado por el profesor' : 'Con los valores del centro'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {dirty && <p className="hint">Guarda primero los valores: se aplican los guardados.</p>}
          <div>
            <button type="button" className="btn" disabled={selected.length === 0 || dirty || busy} onClick={() => setConfirming(true)}>
              {`Aplicar a ${selected.length} ${selected.length === 1 ? 'grupo' : 'grupos'}`}
            </button>
          </div>
        </section>
      </div>

      {confirming && (
        <Dialog title="Aplicar los valores del centro" onClose={() => setConfirming(false)}>
          <p>{`Se sustituirá la nota de las tres evaluaciones de: ${selected.map((g) => g.name).join(', ')}. Los cambios de sus profesores se perderán.`}</p>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setConfirming(false)}>Cancelar</button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={doApply}>Confirmar</button>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}
