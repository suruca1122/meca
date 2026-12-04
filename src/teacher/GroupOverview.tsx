import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatGrade } from '@shared/grade';
import { examResults, listExams, type Exam, type StudentExamRow } from '../data/exams';
import { listEvaluations, type EvaluationConfig } from '../data/grading';
import type { Group } from '../data/groups';
import { listStudents, type Person } from '../data/people';
import { listResultsOfStudents, listUnlocks, type PracticeResult } from '../data/practice';
import { formatDayMonth } from '../lib/format';
import { toSpanishError } from '../lib/errors';
import { isoToMadrid, todayInMadrid } from '../lib/madrid';
import { currentEvaluation } from '../practice/estimate';
import { currentLesson, lessonProgress } from '../practice/progress';
import { evaluationPeriod, groupSummary, inPeriod, lastExam, lastSeenLabel, studentState, studentStats } from './stats';
import StudentAside from './StudentAside';
import StudentsTable, { type OverviewRow } from './StudentsTable';

export type OverviewData = {
  group: Group; evaluations: EvaluationConfig[]; evaluation: EvaluationConfig;
  students: Person[]; results: PracticeResult[]; unlocks: Record<string, number>;
  /** Exámenes de la evaluación actual y sus filas por examen. */
  exams: Exam[]; examRows: Record<string, StudentExamRow[]>;
};

export async function loadOverview(group: Group): Promise<OverviewData> {
  const [evaluations, students] = await Promise.all([listEvaluations(group.id), listStudents(group.id)]);
  const evaluation = currentEvaluation(evaluations, todayInMadrid())!;
  const ids = students.map((s) => s.id);
  const [results, unlocks, exams] = await Promise.all([
    ids.length ? listResultsOfStudents(ids) : Promise.resolve([]),
    ids.length ? listUnlocks(ids) : Promise.resolve({}),
    listExams({ evaluationId: evaluation.id }),
  ]);
  const rows = await Promise.all(exams.map((e) => examResults(e, students, evaluation.config)));
  return { group, evaluations, evaluation, students, results, unlocks, exams, examRows: Object.fromEntries(exams.map((e, i) => [e.id, rows[i]])) };
}

type Props = {
  group: Group;
  load?: (g: Group) => Promise<OverviewData>;
  now?: number;
  onAdd: () => void;
  /** Botones extra de la cabecera (exportar a Excel). */
  actions?: (d: OverviewData, rows: OverviewRow[]) => React.ReactNode;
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
export default function GroupOverview({ group, load = loadOverview, now: fixedNow, onAdd, actions }: Props) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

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
    const byStudent = (id: string) => data.results.filter((r) => r.studentId === id);
    const rows: OverviewRow[] = data.students.map((s) => {
      const mine = byStudent(s.id);
      const st = studentStats(mine, period);
      const examRow = lastRows?.find((r) => r.student.id === s.id);
      return {
        student: s,
        exam: examRow?.grade != null ? formatGrade(examRow.grade) : examRow?.status === 'absent' ? 'No presentado' : '—',
        bestPpm: st.bestPpm, errorRate: st.errorRate, practiceMs: st.practiceMs,
        lesson: currentLesson(lessonProgress(mine, data.unlocks[s.id] ?? 1)),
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
    return { rows, summary, last, period, prevEv };
  }, [data, fixedNow]);

  if (!data || !view) return error ? <p role="alert" className="error">{error}</p> : <p className="loading">Cargando…</p>;
  const { rows, summary, last, period, prevEv } = view;
  const ev = data.evaluation;
  const student = data.students.find((s) => s.id === selected);
  const n = data.students.length;

  return (
    <div className="stack" style={{ gap: 20 }}>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="section-head">
        <p className="muted">{`${n} ${n === 1 ? 'alumno' : 'alumnos'} · ${ev.name}${ev.endsOn ? ` (hasta el ${formatDayMonth(ev.endsOn)})` : ''}`}</p>
        <div className="row" style={{ gap: 8 }}>
          {actions?.(data, rows)}
          <button type="button" className="btn btn-primary" onClick={onAdd}>+ Añadir alumno</button>
        </div>
      </div>
      <div className="kpis">
        <Kpi label="Media del examen" value={summary.examMean === null ? '—' : formatGrade(summary.examMean)}
          note={last ? `${last.title} · ${summary.presented} ${summary.presented === 1 ? 'presentado' : 'presentados'}` : 'Sin exámenes todavía'} />
        <Kpi label="Aprobados" value={last ? `${summary.passed} / ${summary.presented}` : '—'} tone="ok"
          note={summary.presented ? `${Math.round((summary.passed / summary.presented) * 100)} % de los presentados` : 'Nadie presentado todavía'} />
        <Kpi label="PPM media" value={summary.ppmMean === null ? '—' : String(summary.ppmMean)}
          note={summary.ppmDelta === null || !prevEv ? 'Mejor marca de cada alumno en la evaluación'
            : `${summary.ppmDelta >= 0 ? '+' : '−'}${Math.abs(summary.ppmDelta)} respecto a la ${prevEv.name}`} />
        <Kpi label="Sin practicar 7 días" value={String(summary.idle7)} tone={summary.idle7 ? 'bad' : ''}
          note={summary.idle7 ? 'Revisa su estado en la tabla' : 'Todos han practicado'} />
      </div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="card grow"><StudentsTable rows={rows} selectedId={selected ?? undefined} onSelect={setSelected} onChanged={reload} /></div>
        {student && (
          <StudentAside student={student} config={ev.config} exams={data.exams} examRows={data.examRows} onChanged={reload}
            results={data.results.filter((r) => r.studentId === student.id && inPeriod(r.createdAt, period))} />
        )}
      </div>
    </div>
  );
}
