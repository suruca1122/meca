import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { formatGrade } from '@shared/grade';
import AccountActions from '../admin/AccountActions';
import { examResults, getExamText, listExams, type Exam, type StudentExamRow } from '../data/exams';
import { listEvaluations, type EvaluationConfig } from '../data/grading';
import { getGroup, type Group } from '../data/groups';
import { getEnrolledStudent, type Person } from '../data/people';
import { listResultsOfStudents, type PracticeResult } from '../data/practice';
import { formatDate, formatDuration, formatRate } from '../lib/format';
import { toSpanishError } from '../lib/errors';
import { isoToMadrid, todayInMadrid } from '../lib/madrid';
import Keyboard from '../practice/Keyboard';
import { currentEvaluation } from '../practice/estimate';
import AppShell from '../ui/AppShell';
import Dialog from '../ui/Dialog';
import CorrectedExam from './CorrectedExam';
import PpmChart from './PpmChart';
import { chartPoints, sumKeyErrors } from './StudentAside';
import { evaluationPeriod, inPeriod, lastSeenLabel } from './stats';

export type StudentData = {
  student: Person; group: Group; evaluation: EvaluationConfig;
  /** Todas sus prácticas. */
  results: PracticeResult[];
  /** Todos los exámenes del grupo, con su fila. */
  exams: { exam: Exam; row: StudentExamRow }[];
};

export async function loadStudent(studentId: string): Promise<StudentData | null> {
  const enrolled = await getEnrolledStudent(studentId);
  if (!enrolled) return null;
  const [group, evaluations, results, exams] = await Promise.all([
    getGroup(enrolled.groupId), listEvaluations(enrolled.groupId), listResultsOfStudents([studentId]), listExams({ groupId: enrolled.groupId }),
  ]);
  if (!group) return null;
  const rows = await Promise.all(exams.map((e) => examResults(e, [enrolled.student], evaluations.find((ev) => ev.id === e.evaluationId)!.config)));
  return {
    student: enrolled.student, group, evaluation: currentEvaluation(evaluations, todayInMadrid())!, results,
    exams: exams.map((exam, i) => ({ exam, row: rows[i][0] })),
  };
}

type HistoryRow = { key: string; at: string; kind: 'Práctica' | 'Examen'; what: string; durationMs: number; ppm: number; errors: number; accuracy: number };

const PAGE = 50;

function practiceName(r: PracticeResult): string {
  if (r.source === 'lesson') return `Lección ${r.lessonNumber} · ejercicio ${r.exerciseNumber}`;
  if (r.source === 'reinforcement') return 'Refuerzo';
  return r.title;
}

export function historyRows(d: StudentData): HistoryRow[] {
  const practices: HistoryRow[] = d.results.map((r) => ({
    key: `p${r.id}`, at: r.createdAt, kind: 'Práctica', what: practiceName(r), durationMs: r.durationMs, ppm: r.ppm, errors: r.errors, accuracy: r.accuracy,
  }));
  const exams: HistoryRow[] = d.exams.flatMap(({ exam, row }) => {
    const a = row.attempt;
    if (!a || a.voidedAt) return [];
    return [{
      key: `x${a.id}`, at: a.submittedAt ?? a.deadline, kind: 'Examen' as const, what: exam.title, durationMs: a.durationMs, ppm: a.ppm, errors: a.errors,
      accuracy: a.keystrokes ? 1 - a.errors / a.keystrokes : 0,
    }];
  });
  return [...practices, ...exams].sort((x, y) => y.at.localeCompare(x.at));
}

type Props = { load?: (studentId: string) => Promise<StudentData | null>; loadText?: (examId: string) => Promise<string | null> };

/** Ficha completa del alumno: evolución, teclas, historial y exámenes corregidos. */
export default function StudentPage({ load = loadStudent, loadText = getExamText }: Props) {
  const { studentId = '' } = useParams();
  const [data, setData] = useState<StudentData | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [viewing, setViewing] = useState<{ exam: Exam; row: StudentExamRow; text: string | null } | null>(null);

  const reload = () => load(studentId).then(setData, (e) => setError(toSpanishError(e)));
  useEffect(() => { void reload(); }, [studentId]); // eslint-disable-line react-hooks/exhaustive-deps

  const view = useMemo(() => {
    if (!data) return null;
    const period = evaluationPeriod(data.evaluation, isoToMadrid(data.group.createdAt).date);
    const inEval = data.results.filter((r) => inPeriod(r.createdAt, period));
    return { inEval, history: historyRows(data) };
  }, [data]);

  const open = async (exam: Exam, row: StudentExamRow) => {
    try {
      setViewing({ exam, row, text: await loadText(exam.id) });
    } catch (e) {
      setError(toSpanishError(e));
    }
  };

  let body;
  if (error && data === undefined) body = <p role="alert" className="error">{error}</p>;
  else if (data === undefined || (data && !view)) body = <p className="loading">Cargando…</p>;
  else if (data === null) body = <div className="card"><p>Ese alumno no existe o no es de tus grupos</p></div>;
  else {
    const { student, group, evaluation, exams } = data;
    const { inEval, history } = view!;
    body = (
      <div className="stack" style={{ gap: 20 }}>
        {error && <p role="alert" className="error">{error}</p>}
        <p><Link to={`/profesor/${group.id}`}>← Volver al grupo</Link></p>
        <div className="section-head">
          <div>
            <h1>{student.fullName}</h1>
            <p className="muted">{`${group.name} · Usuario: ${student.username} · Últ. conexión: ${lastSeenLabel(student.lastSeenAt ?? null, Date.now())}`}</p>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}><AccountActions person={student} onChanged={() => void reload()} /></div>
        </div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <section className="card grow stack" style={{ gap: 6 }} aria-label="Evolución">
            <h2>{`Evolución en la ${evaluation.name}`}</h2>
            <PpmChart points={chartPoints(inEval)} target={evaluation.config.minPpm[4]} />
          </section>
          <section className="card grow stack" style={{ gap: 6 }} aria-label="Teclas que más falla">
            <h2>Teclas que más falla</h2>
            <Keyboard next={undefined} heat={sumKeyErrors(inEval)} />
          </section>
        </div>
        <section className="card stack" aria-labelledby="corregidos">
          <h2 id="corregidos">Exámenes corregidos</h2>
          {exams.length === 0 ? <p className="muted">Todavía no hay exámenes.</p> : (
            <ul className="plain-list">
              {exams.map(({ exam, row }) => (
                <li key={exam.id} className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{exam.title} <span className="muted small">{formatDate(exam.opensAt)}</span></span>
                  <strong>{row.grade != null ? formatGrade(row.grade) : row.status === 'absent' ? 'No presentado' : 'Pendiente'}</strong>
                  {row.attempt && <button type="button" className="btn" onClick={() => void open(exam, row)}>Ver examen</button>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card stack">
          <div className="table-wrap">
            <table>
              <caption className="section-caption">Historial</caption>
              <thead><tr><th>Fecha</th><th>Tipo</th><th>Lección o título</th><th>Duración</th><th>PPM</th><th>Errores</th><th>Precisión</th></tr></thead>
              <tbody>
                {history.slice(0, shown).map((h) => (
                  <tr key={h.key}>
                    <td>{formatDate(h.at)}</td><td>{h.kind}</td><td>{h.what}</td><td>{formatDuration(h.durationMs)}</td>
                    <td>{Math.round(h.ppm)}</td><td>{h.errors}</td><td>{formatRate(h.accuracy)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {history.length === 0 && <p className="muted">Todavía no ha practicado.</p>}
          {history.length > shown && <button type="button" className="btn" onClick={() => setShown((n) => n + PAGE)}>Ver más</button>}
        </section>
      </div>
    );
  }

  return (
    <AppShell>
      {body}
      {viewing && data && (
        <Dialog title={`${viewing.exam.title} · ${data.student.fullName}`} onClose={() => setViewing(null)}>
          <CorrectedExam typed={viewing.row.attempt?.typed ?? ''} text={viewing.text ?? ''} />
          {viewing.row.override && <p className="muted small">{`Nota a mano: ${formatGrade(viewing.row.override.grade)} · ${viewing.row.override.reason}`}</p>}
          <div className="dialog-actions"><button type="button" className="btn btn-primary" onClick={() => setViewing(null)}>Cerrar</button></div>
        </Dialog>
      )}
    </AppShell>
  );
}
