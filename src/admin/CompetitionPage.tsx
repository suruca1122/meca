import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { finalStanding, rank, roundPhase, type Scoring } from '@shared/competition';
import * as data from '../data/competitions';
import type { Competition, CompetitionGroup, Entry, Person, Round } from '../data/competitions';
import { listGroups, type Group } from '../data/groups';
import { listTexts, type CustomText } from '../data/texts';
import { getActiveYear } from '../data/years';
import { toSpanishError } from '../lib/errors';
import { LESSONS } from '../practice/lessons';
import AppShell from '../ui/AppShell';
import Dialog from '../ui/Dialog';
import RoundDialog from './RoundDialog';

export type CompetitionApi = Pick<typeof data,
  'getCompetition' | 'listCompetitionGroups' | 'setCompetitionGroups' | 'listCandidates' | 'listMembers' | 'setMembers' | 'listRounds'
  | 'listEntries' | 'createRound' | 'updateRound' | 'deleteRound' | 'startRound' | 'cancelStart' | 'disqualify' | 'renameCompetition'
  | 'setScoring' | 'finishCompetition'> & { listGroups: () => Promise<Group[]>; listTexts: () => Promise<CustomText[]> };

const defaultApi: CompetitionApi = {
  ...data,
  listGroups: async () => { const y = await getActiveYear(); return listGroups(y ? { schoolYearId: y.id } : {}); },
  listTexts: () => listTexts(),
};

type RoundData = { round: Round; entries: Entry[] };
const scoreOf = (e: Entry) => ({ ...e, disqualified: !!e.disqualifiedReason });
const pct = (a: number) => `${(a * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`;
const minutes = (s: number) => `${s / 60} ${s === 60 ? 'minuto' : 'minutos'}`;
const PHASE_LABEL = { ready: 'Preparada', countdown: 'Cuenta atrás', racing: 'En carrera', finished: 'Terminada' } as const;

function download(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Una competición: grupos y centros, inscritos, rondas con su salida y tabla en directo, y resultado final. */
export default function CompetitionPage({ api = defaultApi, pollMs = 2000 }: { api?: CompetitionApi; pollMs?: number }) {
  const { id = '' } = useParams();
  const teacherMode = useAuth().profile?.role === 'teacher';
  const [comp, setComp] = useState<Competition | null | undefined>(undefined);
  const [groups, setGroups] = useState<CompetitionGroup[]>([]);
  const [candidates, setCandidates] = useState<Person[]>([]);
  const [members, setMembersState] = useState<Person[]>([]);
  const [rounds, setRounds] = useState<RoundData[]>([]);
  const [allGroups, setAllGroups] = useState<Group[]>([]);
  const [texts, setTexts] = useState<CustomText[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [dialog, setDialog] = useState<null | { kind: 'round'; edit?: RoundData } | { kind: 'dq'; roundId: string; person: Entry } | { kind: 'finish' } | { kind: 'rename' }>(null);

  const loadRounds = useCallback(async () => {
    const rs = await api.listRounds(id);
    setRounds(await Promise.all(rs.map(async (round) => ({ round, entries: await api.listEntries(round.id) }))));
    setNow(Date.now());
  }, [api, id]);

  const loadAll = useCallback(async () => {
    try {
      const c = await api.getCompetition(id);
      setComp(c);
      if (!c) return;
      const [g, cand, mem] = await Promise.all([api.listCompetitionGroups(id), api.listCandidates(id), api.listMembers(id)]);
      setGroups(g);
      setCandidates(cand);
      setMembersState(mem);
      await loadRounds();
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, [api, id, loadRounds]);

  useEffect(() => { void loadAll(); }, [loadAll]);
  useEffect(() => {
    api.listGroups().then(setAllGroups).catch(() => {});
    api.listTexts().then(setTexts).catch(() => {});
  }, [api]);

  const live = rounds.some((r) => { const p = roundPhase(r.round, now); return p === 'countdown' || p === 'racing'; });
  useEffect(() => {
    const t = setInterval(() => { if (live) void loadRounds().catch(() => {}); else setNow(Date.now()); }, live ? pollMs : 1000);
    return () => clearInterval(t);
  }, [live, loadRounds, pollMs]);

  async function act(fn: () => Promise<unknown>, reload: () => Promise<void> = loadAll) {
    setError(null);
    try {
      await fn();
      await reload();
    } catch (e) {
      setError(toSpanishError(e));
    }
  }

  if (comp === undefined) return <AppShell><p className="loading">Cargando…</p></AppShell>;
  if (comp === null) return <AppShell><div className="card"><p>Esa competición no existe</p></div></AppShell>;

  const screenUrl = `${window.location.origin}/pantalla/${comp.screenCode}`;
  const finished = !!comp.finishedAt;
  const standing = finalStanding(rounds.filter((r) => r.round.startsAt).map((r) => ({ position: r.round.position, entries: r.entries.map(scoreOf) })), comp.scoring);

  return (
    <AppShell>
      <div className="stack" style={{ gap: 20 }}>
        <Link to={teacherMode ? '/profesor/competiciones' : '/admin/competiciones'}>← Competiciones</Link>
        <div className="section-head">
          <div>
            <h1>{comp.name}</h1>
            <p className="muted">{finished ? 'Competición terminada' : 'Pantalla para el público:'} {!finished && <a href={screenUrl} target="_blank" rel="noreferrer">{`/pantalla/${comp.screenCode}`}</a>}</p>
          </div>
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <span className="screen-code" aria-label="Código de la pantalla">{comp.screenCode}</span>
            <button type="button" className="btn" onClick={() => void navigator.clipboard?.writeText(screenUrl)}>Copiar enlace</button>
            {!finished && <button type="button" className="btn" onClick={() => setDialog({ kind: 'rename' })}>Cambiar nombre</button>}
          </div>
        </div>
        {error && <p role="alert" className="error">{error}</p>}

        <GroupsSection groups={groups} allGroups={allGroups} disabled={finished} teacherMode={teacherMode}
          save={(gs) => act(() => api.setCompetitionGroups(id, gs))} />
        <MembersSection candidates={candidates} members={members} disabled={finished}
          save={(ids) => act(() => api.setMembers(id, ids))} />

        <section className="stack" aria-labelledby="h-rondas">
          <div className="section-head">
            <h2 id="h-rondas">Rondas</h2>
            {!finished && <button type="button" className="btn btn-primary" onClick={() => setDialog({ kind: 'round' })}>+ Añadir ronda</button>}
          </div>
          {rounds.length === 0 && <p className="muted">Todavía no hay rondas.</p>}
          {rounds.map((r) => {
            const phase = roundPhase(r.round, now);
            const ranked = rank(r.entries.map(scoreOf));
            const pos = new Map(ranked.map((x) => [x.studentId, x.position]));
            const rows = [...r.entries].sort((a, b) => (pos.get(a.studentId) ?? 999) - (pos.get(b.studentId) ?? 999) || a.fullName.localeCompare(b.fullName, 'es'));
            const textLabel = r.round.source === 'lesson' ? `Lección ${r.round.lessonNumber} · ejercicio ${r.round.exerciseNumber}` : 'Texto propio';
            return (
              <section key={r.round.id} className="card stack" aria-label={r.round.name}>
                <div className="section-head">
                  <div>
                    <h3>{r.round.name} <span className={`tag ${phase === 'racing' || phase === 'countdown' ? 'ok' : ''}`}>{PHASE_LABEL[phase]}</span></h3>
                    <p className="muted small">{`${minutes(r.round.durationS)} · ${textLabel}${r.round.allowBackspace ? ' · se puede borrar' : ''} · ${r.entries.length} participantes`}</p>
                  </div>
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    {phase === 'ready' && !finished && <>
                      <button type="button" className="btn" onClick={() => setDialog({ kind: 'round', edit: r })}>Editar</button>
                      <button type="button" className="btn btn-danger" onClick={() => void act(() => api.deleteRound(r.round.id))}>Borrar</button>
                      {!live && <button type="button" className="btn btn-primary" onClick={() => void act(() => api.startRound(r.round.id), loadRounds)}>Dar la salida</button>}
                    </>}
                    {phase === 'countdown' && <button type="button" className="btn btn-danger" onClick={() => void act(() => api.cancelStart(r.round.id), loadRounds)}>Anular salida</button>}
                    {phase === 'finished' && !finished && <>
                      <button type="button" className="btn" onClick={() => void act(() => api.createRound(id, {
                        name: `Ronda ${rounds.length + 1}`, durationS: r.round.durationS, source: r.round.source, lessonNumber: r.round.lessonNumber ?? undefined,
                        exerciseNumber: r.round.exerciseNumber ?? undefined, customTextId: r.round.customTextId ?? undefined,
                        body: bodyOf(r.round, texts), allowBackspace: r.round.allowBackspace,
                        studentIds: r.entries.map((e) => e.studentId).filter((s) => members.some((m) => m.studentId === s)),
                      }))}>Repetir ronda</button>
                      <button type="button" className="btn" onClick={() => download(`${comp.name} - ${r.round.name}.csv`,
                        data.entriesCsv(rows.map((e) => ({ ...e, position: pos.get(e.studentId) ?? null })), r.round.endsAt))}>Descargar CSV</button>
                    </>}
                  </div>
                </div>
                {phase !== 'ready' && (
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Puesto</th><th>Nombre</th>{!teacherMode && <th>Centro</th>}<th>Grupo</th><th>PPM netas</th><th>PPM</th><th>Errores</th><th>Precisión</th><th>Salidas de la ventana</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead>
                      <tbody>
                        {rows.map((e) => (
                          <tr key={e.studentId} className={e.disqualifiedReason ? 'row-bad' : undefined}>
                            <td>{pos.get(e.studentId) ?? '—'}</td>
                            <td>{e.fullName}</td>{!teacherMode && <td>{e.centre}</td>}<td>{e.groupName}</td>
                            <td><strong>{e.netPpm}</strong></td><td>{e.ppm.toLocaleString('es-ES')}</td><td>{e.errors}</td><td>{pct(e.accuracy)}</td>
                            <td>{e.leftWindow}</td><td>{data.entryStatus(e, r.round.endsAt, now)}</td>
                            <td>{e.disqualifiedReason
                              ? <button type="button" className="btn" onClick={() => void act(() => api.disqualify(r.round.id, e.studentId, null), loadRounds)}>Readmitir</button>
                              : <button type="button" className="btn" onClick={() => setDialog({ kind: 'dq', roundId: r.round.id, person: e })}>Descalificar</button>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </section>

        <section className="card stack" aria-labelledby="h-resultado">
          <h2 id="h-resultado">Resultado</h2>
          <fieldset className="stack" style={{ border: 0, padding: 0, gap: 6 }} disabled={finished}>
            <legend className="field"><span>Cómo se decide</span></legend>
            {([['last_round', 'La última ronda decide'], ['best', 'La mejor marca de cada estudiante']] as [Scoring, string][]).map(([v, label]) => (
              <label key={v}><input type="radio" name="scoring" checked={comp.scoring === v}
                onChange={() => void act(() => api.setScoring(id, v))} /> {label}</label>
            ))}
          </fieldset>
          {standing.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Puesto</th><th>Nombre</th><th>{teacherMode ? 'Grupo' : 'Centro'}</th><th>PPM netas</th><th>Precisión</th><th>Errores</th></tr></thead>
                <tbody>{standing.map((s) => (
                  <tr key={s.studentId}><td>{s.position}</td><td>{s.fullName}</td><td>{s.centre}</td><td><strong>{s.netPpm}</strong></td><td>{pct(s.accuracy)}</td><td>{s.errors}</td></tr>
                ))}</tbody>
              </table>
            </div>
          ) : <p className="muted">La clasificación aparecerá cuando termine la primera ronda.</p>}
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {standing.length > 0 && <button type="button" className="btn" onClick={() => download(`${comp.name} - final.csv`,
              data.entriesCsv(standing.map((s) => ({ ...s, disqualifiedReason: null })) as (Entry & { position: number })[]))}>Descargar CSV final</button>}
            <button type="button" className="btn" onClick={() => window.print()}>Imprimir</button>
            {!finished && <button type="button" className="btn btn-primary" disabled={live} onClick={() => setDialog({ kind: 'finish' })}>Terminar competición</button>}
          </div>
        </section>
      </div>

      {dialog?.kind === 'round' && (
        <RoundDialog members={members} history={rounds} texts={texts} nextPosition={rounds.length + 1}
          initial={dialog.edit ? { round: dialog.edit.round, studentIds: dialog.edit.entries.map((e) => e.studentId) } : undefined}
          save={(r) => (dialog.edit ? api.updateRound(dialog.edit.round.id, r) : api.createRound(id, r))}
          onClose={() => setDialog(null)} onSaved={() => { setDialog(null); void loadAll(); }} />
      )}
      {dialog?.kind === 'dq' && (
        <ReasonDialog title={`Descalificar a ${dialog.person.fullName}`} label="Motivo" action="Descalificar" onClose={() => setDialog(null)}
          onSubmit={(reason) => { const d = dialog; setDialog(null); void act(() => api.disqualify(d.roundId, d.person.studentId, reason), loadRounds); }} />
      )}
      {dialog?.kind === 'rename' && (
        <ReasonDialog title="Cambiar nombre" label="Nombre" action="Guardar" initial={comp.name} onClose={() => setDialog(null)}
          onSubmit={(name) => { setDialog(null); void act(() => api.renameCompetition(id, name)); }} />
      )}
      {dialog?.kind === 'finish' && (
        <Dialog title="¿Terminar la competición?" onClose={() => setDialog(null)}>
          <p>La pantalla mostrará el podio y la clasificación final. Después no se pueden añadir rondas.</p>
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setDialog(null)}>Cancelar</button>
            <button type="button" className="btn btn-primary" onClick={() => { setDialog(null); void act(() => api.finishCompetition(id)); }}>Sí, terminar</button>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}

function bodyOf(r: Round, texts: CustomText[]): string {
  // El texto guardado ya está repetido; para repetir la ronda se vuelve a partir del original.
  if (r.source === 'custom') return texts.find((t) => t.id === r.customTextId)?.body ?? '';
  return LESSONS[(r.lessonNumber ?? 1) - 1]?.exercises[(r.exerciseNumber ?? 1) - 1]?.text ?? '';
}

function ReasonDialog({ title, label, action, initial = '', onClose, onSubmit }: {
  title: string; label: string; action: string; initial?: string; onClose: () => void; onSubmit: (v: string) => void;
}) {
  const [v, setV] = useState(initial);
  return (
    <Dialog title={title} onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (v.trim()) onSubmit(v.trim()); }}>
        <label className="field"><span>{label}</span><input value={v} onChange={(e) => setV(e.target.value)} maxLength={200} required /></label>
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={!v.trim()}>{action}</button>
        </div>
      </form>
    </Dialog>
  );
}

function GroupsSection({ groups, allGroups, disabled, teacherMode, save }: {
  groups: CompetitionGroup[]; allGroups: Group[]; disabled: boolean; teacherMode: boolean;
  save: (g: { groupId: string; centreLabel: string }[]) => Promise<void>;
}) {
  const [draft, setDraft] = useState(groups.map((g) => ({ groupId: g.groupId, centreLabel: g.centreLabel })));
  const [adding, setAdding] = useState('');
  useEffect(() => { setDraft(groups.map((g) => ({ groupId: g.groupId, centreLabel: g.centreLabel }))); }, [groups]);
  const groupName = (gid: string) => {
    const g = allGroups.find((x) => x.id === gid) ?? groups.find((x) => x.groupId === gid);
    return g ? ('name' in g ? g.name : g.groupName) : '';
  };
  const nameOf = (gid: string) => {
    const g = allGroups.find((x) => x.id === gid) ?? groups.find((x) => x.groupId === gid);
    if (!g) return gid;
    return teacherMode ? groupName(gid) : `${groupName(gid)} · ${g.teacherName}`;
  };
  // En las competiciones del profesorado no hay centros: cada grupo se etiqueta con su nombre (se ve en la pantalla).
  const toSave = () => (teacherMode ? draft.map((d) => ({ ...d, centreLabel: groupName(d.groupId).slice(0, 80) || d.centreLabel })) : draft);
  const free = allGroups.filter((g) => !draft.some((d) => d.groupId === g.id));
  const changed = JSON.stringify(toSave()) !== JSON.stringify(groups.map((g) => ({ groupId: g.groupId, centreLabel: g.centreLabel })));
  return (
    <section className="card stack" aria-labelledby="h-grupos">
      <h2 id="h-grupos">{teacherMode ? 'Grupos' : 'Grupos y centros'}</h2>
      {draft.length === 0 && <p className="muted">{teacherMode
        ? 'Añade los grupos que participan. En la pantalla, debajo de cada nombre, se verá su grupo.'
        : 'Añade los grupos que participan. Cada grupo lleva el nombre de su centro, que se verá en la pantalla.'}</p>}
      <ul className="plain-list stack" style={{ gap: 6 }}>
        {draft.map((d, i) => (
          <li key={d.groupId} className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="grow">{nameOf(d.groupId)}</span>
            {!teacherMode && <label className="row" style={{ gap: 6, alignItems: 'center' }}><span className="small">Centro</span>
              <input value={d.centreLabel} disabled={disabled} maxLength={80}
                onChange={(e) => setDraft(draft.map((x, j) => (j === i ? { ...x, centreLabel: e.target.value } : x)))} />
            </label>}
            {!disabled && <button type="button" className="btn" onClick={() => setDraft(draft.filter((_, j) => j !== i))}>Quitar</button>}
          </li>
        ))}
      </ul>
      {!disabled && (
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label className="field"><span>Añadir grupo</span>
            <select value={adding} onChange={(e) => setAdding(e.target.value)}>
              <option value="">Elige un grupo…</option>
              {free.map((g) => <option key={g.id} value={g.id}>{teacherMode ? g.name : `${g.name} · ${g.teacherName}`}</option>)}
            </select>
          </label>
          <button type="button" className="btn" disabled={!adding} onClick={() => { setDraft([...draft, { groupId: adding, centreLabel: 'IES Rey Don García' }]); setAdding(''); }}>+ Añadir grupo</button>
          <button type="button" className="btn btn-primary" disabled={!changed} onClick={() => void save(toSave())}>Guardar grupos</button>
        </div>
      )}
    </section>
  );
}

function MembersSection({ candidates, members, disabled, save }: {
  candidates: Person[]; members: Person[]; disabled: boolean; save: (ids: string[]) => Promise<void>;
}) {
  const initial = () => new Set(members.length ? members.map((m) => m.studentId) : candidates.map((c) => c.studentId));
  const [picked, setPicked] = useState<Set<string>>(initial);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPicked(initial()), [members, candidates]);
  const list = [...candidates, ...members.filter((m) => !candidates.some((c) => c.studentId === m.studentId))];
  const saved = new Set(members.map((m) => m.studentId));
  const changed = picked.size !== saved.size || [...picked].some((p) => !saved.has(p));
  return (
    <section className="card stack" aria-labelledby="h-inscritos">
      <div className="section-head">
        <h2 id="h-inscritos">{`Inscritos (${saved.size})`}</h2>
        {!disabled && <button type="button" className="btn btn-primary" disabled={!changed} onClick={() => void save(list.filter((p) => picked.has(p.studentId)).map((p) => p.studentId))}>Guardar inscritos</button>}
      </div>
      {list.length === 0 ? <p className="muted">Cuando añadas grupos, aquí aparecerá su alumnado.</p> : (
        <ul className="plain-list" style={{ columns: 3, maxHeight: 320, overflow: 'auto' }}>
          {list.map((p) => (
            <li key={p.studentId}><label>
              <input type="checkbox" disabled={disabled} checked={picked.has(p.studentId)}
                onChange={() => { const n = new Set(picked); if (n.has(p.studentId)) n.delete(p.studentId); else n.add(p.studentId); setPicked(n); }} />
              {` ${p.fullName}`} <span className="muted small">{p.centre}</span>
            </label></li>
          ))}
        </ul>
      )}
    </section>
  );
}
