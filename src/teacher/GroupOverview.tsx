import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatGrade } from '@shared/grade';
import { examResults, listExams, type Exam, type StudentExamRow } from '../data/exams';
import { listEvaluations, type EvaluationConfig } from '../data/grading';
import type { Group } from '../data/groups';
import { listStudents, type Person } from '../data/people';
import { listGames, type GameResult } from '../data/games';
import { getGroupSettings, type GroupSettings } from '../data/motivation';
import { countable, DEFAULT_MIN_ACCURACY, isAnomalous } from '../practice/quality';
import { getGroupUnlock, listResultsOfStudents, listUnlocks, type PracticeResult } from '../data/practice';
import { formatDayMonth } from '../lib/format';
import { downloadXlsx, type Sheet } from '../lib/xlsx';
import Dialog from '../ui/Dialog';
import { exportFileName, groupWorkbook } from './exportGroup';
import { toSpanishError } from '../lib/errors';
import { isoToMadrid, todayInMadrid } from '../lib/madrid';
import { currentEvaluation } from '../practice/estimate';
import { groupRule } from '../practice/passRule';
import { currentLesson, effectiveUnlock, lessonProgress } from '../practice/progress';
import { evaluationPeriod, groupSummary, inPeriod, lastExam, lastSeenLabel, studentState, studentStats } from './stats';
import StudentAside from './StudentAside';
import GroupUnlockDialog from './GroupUnlockDialog';
import { listGoals, type Goal } from '../data/motivation';
import { pilotLevel } from '../motivation/summary';
import StudentsTable, { type OverviewRow } from './StudentsTable';

export type OverviewData = {
  group: Group; evaluations: EvaluationConfig[]; evaluation: EvaluationConfig;
  students: Person[]; results: PracticeResult[]; unlocks: Record<string, number>; groupUnlock: number; goals: Goal[];
  /** Ajustes del grupo (precisión mínima). Sin ellos, los de por defecto. */
  settings?: GroupSettings;
  /** Partidas de minijuegos (para el nivel de piloto). */
  games?: GameResult[];
  /** Exámenes de la evaluación actual y sus filas por examen. */
  exams: Exam[]; examRows: Record<string, StudentExamRow[]>;
};

/** Exámenes de una evaluación y sus filas por examen. */
export async function loadEvaluationExams(ev: EvaluationConfig, students: Person[]): Promise<Pick<OverviewData, 'exams' | 'examRows'>> {
  const exams = await listExams({ evaluationId: ev.id });
  const rows = await Promise.all(exams.map((e) => examResults(e, students, ev.config)));
  return { exams, examRows: Object.fromEntries(exams.map((e, i) => [e.id, rows[i]])) };
}

export async function loadOverview(group: Group): Promise<OverviewData> {
  const [evaluations, students] = await Promise.all([listEvaluations(group.id), listStudents(group.id)]);
  const evaluation = currentEvaluation(evaluations, todayInMadrid())!;
  const ids = students.map((s) => s.id);
  const [results, unlocks, groupUnlock, goals, ex, games, settings] = await Promise.all([
    ids.length ? listResultsOfStudents(ids) : Promise.resolve([]),
    ids.length ? listUnlocks(ids) : Promise.resolve({}),
    getGroupUnlock(group.id),
    listGoals(group.id),
    loadEvaluationExams(evaluation, students),
    listGames(ids),
    getGroupSettings(group.id),
  ]);
  return { group, evaluations, evaluation, students, results, unlocks, groupUnlock, goals, games, settings, ...ex };
}

type Props = {
  group: Group;
  load?: (g: Group) => Promise<OverviewData>;
  now?: number;
  onAdd: () => void;
  download?: (name: string, sheets: Sheet[]) => void;
  loadExams?: typeof loadEvaluationExams;
};

function Kpi({ label, value, note, tone }: { label: string; value: string; note: string; tone?: string }) {
  return (
    <div className="card" role="group" aria-label={label}>
      <div className="kpi-label">{label}</div>
      <div className={`kpi-value ${tone ?? ''}`}>{value}</div>
      <div className="muted small">{note}</div>
    </div>
  );
}

/** Panel del grupo (boceto 3): resumen, tabla de alumnos con su estado y ficha lateral. */
export default function GroupOverview({ group, load = loadOverview, now: fixedNow, onAdd, download = downloadXlsx, loadExams = loadEvaluationExams }: Props) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await load(group));
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, [group, load]);
  useEffect(() => { void reload(); }, [reload]);

  const view = useMemo(() => {
    if (!data) return null;
    const now = fixedNow ?? Date.now();
    const courseStart = isoToMadrid(data.group.createdAt).date;
    const period = evaluationPeriod(data.evaluation, courseStart);
    const prevEv = data.evaluations.find((e) => e.ordinal === data.evaluation.ordinal - 1);
    const closed = data.exams.filter((e) => Date.parse(e.closesAt) < now);
    const last = lastExam(data.exams, now);
    const lastRows = last ? data.examRows[last.id] ?? [] : null;
    // Solo cuentan las prácticas que llegan a la precisión mínima; las anómalas se avisan aunque no cuenten.
    const min = data.settings?.minAccuracy ?? DEFAULT_MIN_ACCURACY;
    const counted = countable(data.results, min);
    const byStudent = (id: string) => counted.filter((r) => r.studentId === id);
    const rows: OverviewRow[] = data.students.map((s) => {
      const mine = byStudent(s.id);
      const st = studentStats(mine, period);
      const examRow = lastRows?.find((r) => r.student.id === s.id);
      return {
        student: s,
        exam: examRow?.grade != null ? formatGrade(examRow.grade) : examRow?.status === 'absent' ? 'No presentado' : '—',
        bestPpm: st.bestPpm, errorRate: st.errorRate, practiceMs: st.practiceMs,
        lesson: currentLesson(lessonProgress(mine, effectiveUnlock(data.unlocks[s.id] ?? 1, data.groupUnlock), groupRule(data.settings, data.evaluations, data.group.level))),
        review: data.results.filter((r) => r.studentId === s.id && inPeriod(r.createdAt, period) && isAnomalous(r)).length,
        state: studentState({
          results: mine.filter((r) => !courseStart || isoToMadrid(r.createdAt).date >= courseStart),
          examRows: closed.map((e) => data.examRows[e.id]?.find((r) => r.student.id === s.id)).filter((r): r is StudentExamRow => !!r),
          now,
        }),
        lastSeen: lastSeenLabel(s.lastSeenAt ?? null, now),
      };
    });
    const stats = data.students.map((s) => studentStats(byStudent(s.id), period));
    const previousBest = data.students.map((s) => (prevEv ? studentStats(byStudent(s.id), evaluationPeriod(prevEv, courseStart)).bestPpm : null));
    const summary = groupSummary({ rows: lastRows, stats, previousBest, now });
    return { rows, summary, last, period, prevEv, courseStart };
  }, [data, fixedNow]);

  const doExport = async () => {
    if (!data || !view || !exporting) return;
    const ev = data.evaluations.find((e) => e.id === exporting)!;
    setBusy(true);
    try {
      const ex = ev.id === data.evaluation.id ? data : await loadExams(ev, data.students);
      const period = evaluationPeriod(ev, view.courseStart);
      const practice = view.rows.map((r) => ({
        student: r.student, lesson: r.lesson, state: r.state,
        stats: studentStats(countable(data.results, data.settings?.minAccuracy).filter((x) => x.studentId === r.student.id), period),
      }));
      download(exportFileName(data.group, ev), groupWorkbook({ evaluation: ev, students: data.students, exams: ex.exams, examRows: ex.examRows, practice }));
      setExporting(null);
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!data || !view) return error ? <p role="alert" className="error">{error}</p> : <p className="loading">Cargando…</p>;
  const { rows, summary, last, period, prevEv } = view;
  const ev = data.evaluation;
  const student = data.students.find((s) => s.id === selected);
  const n = data.students.length;

  return (
    <div className="stack" style={{ gap: 20 }}>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="section-head">
        <p className="muted">{`${n} ${n === 1 ? 'estudiante' : 'estudiantes'} · ${ev.name}${ev.endsOn ? ` (hasta el ${formatDayMonth(ev.endsOn)})` : ''}`}</p>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn" onClick={() => setUnlocking(true)}>Abrir bloques al grupo</button>
          <button type="button" className="btn" onClick={() => setExporting(ev.id)}>Exportar a Excel</button>
          <button type="button" className="btn btn-primary" onClick={onAdd}>+ Añadir estudiante</button>
        </div>
      </div>
      <div className="kpis">
        <Kpi label="Media del examen" value={summary.examMean === null ? '—' : formatGrade(summary.examMean)}
          note={last ? `${last.title} · ${summary.presented} ${summary.presented === 1 ? 'presentado' : 'presentados'}` : 'Sin exámenes todavía'} />
        <Kpi label="Aprobados" value={last ? `${summary.passed} / ${summary.presented}` : '—'} tone="ok"
          note={summary.presented ? `${Math.round((summary.passed / summary.presented) * 100)} % de los presentados` : 'Nadie presentado todavía'} />
        <Kpi label="PPM media" value={summary.ppmMean === null ? '—' : String(summary.ppmMean)}
          note={summary.ppmDelta === null || !prevEv ? 'Mejor marca de cada estudiante en la evaluación'
            : `${summary.ppmDelta >= 0 ? '+' : '−'}${Math.abs(summary.ppmDelta)} respecto a la ${prevEv.name}`} />
        <Kpi label="Sin practicar 7 días" value={String(summary.idle7)} tone={summary.idle7 ? 'bad' : ''}
          note={summary.idle7 ? 'Revisa su estado en la tabla' : 'Todos han practicado'} />
      </div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="card grow"><StudentsTable rows={rows} selectedId={selected ?? undefined} onSelect={setSelected} onChanged={reload} /></div>
        {student && (
          <StudentAside student={student} config={ev.config}
            level={pilotLevel(data.results.filter((r) => r.studentId === student.id), data.goals, effectiveUnlock(data.unlocks[student.id] ?? 1, data.groupUnlock), todayInMadrid(),
              (data.games ?? []).filter((g) => g.studentId === student.id), groupRule(data.settings, data.evaluations, data.group.level)).level} exams={data.exams} examRows={data.examRows} onChanged={reload}
            minAccuracy={data.settings?.minAccuracy}
            results={data.results.filter((r) => r.studentId === student.id && inPeriod(r.createdAt, period))} />
        )}
      </div>
      {unlocking && (
        <GroupUnlockDialog group={data.group} current={data.groupUnlock}
          onClose={() => setUnlocking(false)} onDone={() => { setUnlocking(false); reload(); }} />
      )}
      {exporting && (
        <Dialog title="Exportar a Excel" onClose={() => setExporting(null)}>
          <p className="muted">Un archivo con dos hojas: «Notas» (los exámenes y la nota final) y «Práctica» (lección, PPM, errores, tiempo y estado).</p>
          <label className="field">
            <span>Evaluación</span>
            <select value={exporting} onChange={(e) => setExporting(e.target.value)}>
              {data.evaluations.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </label>
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setExporting(null)}>Cancelar</button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void doExport()}>{busy ? 'Preparando…' : 'Descargar'}</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
