import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { formatGrade, type GradeConfig } from '@shared/grade';
import {
  deleteExam, examResults, getExam, getExamText, overrideGrade, reopenExam, setShowGrade, type Exam, type StudentExamRow,
} from '../data/exams';
import { listEvaluations } from '../data/grading';
import { getGroup } from '../data/groups';
import { listStudents } from '../data/people';
import { formatDate } from '../lib/format';
import { toSpanishError } from '../lib/errors';
import { isoToMadrid } from '../lib/madrid';
import AppShell from '../ui/AppShell';
import Dialog from '../ui/Dialog';
import CorrectedExam from './CorrectedExam';

type Loaded = { exam: Exam; groupName: string; evaluationName: string; config: GradeConfig; rows: StudentExamRow[]; text: string };

async function defaultLoad(examId: string): Promise<Loaded> {
  const exam = await getExam(examId);
  if (!exam) throw new Error('Ese examen no existe o no es tuyo');
  const [group, evaluations, students, text] = await Promise.all([
    getGroup(exam.groupId), listEvaluations(exam.groupId), listStudents(exam.groupId), getExamText(exam.id),
  ]);
  const ev = evaluations.find((e) => e.id === exam.evaluationId)!;
  const rows = await examResults(exam, students, ev.config);
  return { exam, groupName: group?.name ?? '', evaluationName: ev.name, config: ev.config, rows, text: text ?? '' };
}

const STATUS: Record<StudentExamRow['status'], string> = {
  pending: 'Sin empezar', in_progress: 'Haciéndolo', submitted: 'Entregado', absent: 'No presentado',
};

type Props = {
  load?: (examId: string) => Promise<Loaded>;
  reopen?: typeof reopenExam;
  override?: typeof overrideGrade;
  setShow?: typeof setShowGrade;
  remove?: typeof deleteExam;
};

type Action = { kind: 'view' | 'reopen' | 'grade'; row: StudentExamRow } | { kind: 'delete' };

export function windowLabel(exam: Pick<Exam, 'opensAt' | 'closesAt'>): string {
  const a = isoToMadrid(exam.opensAt);
  const b = isoToMadrid(exam.closesAt);
  return `${formatDate(exam.opensAt)} · ${a.time}–${b.date === a.date ? b.time : `${formatDate(exam.closesAt)} ${b.time}`}`;
}

export default function ExamResultsPage({ load = defaultLoad, reopen = reopenExam, override = overrideGrade, setShow = setShowGrade, remove = deleteExam }: Props) {
  const { examId = '' } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<Loaded | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [reason, setReason] = useState('');
  const [grade, setGrade] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await load(examId));
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, [examId, load]);
  useEffect(() => { void reload(); }, [reload]);

  function open(a: Action) {
    setAction(a);
    setReason('');
    setGrade('');
    setError(null);
  }

  async function run(fn: () => Promise<unknown>, after?: () => void) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setAction(null);
      if (after) after(); else await reload();
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  async function toggleShow() {
    if (!data) return;
    const next = !data.exam.showGrade;
    await run(() => setShow(data.exam.id, next), () => setData({ ...data, exam: { ...data.exam, showGrade: next } }));
  }

  const g = Number(grade.replace(',', '.'));
  const gradeOk = grade.trim() !== '' && Number.isFinite(g) && g >= 1 && g <= 10;
  const started = data?.rows.some((r) => r.attempt || r.reopened) ?? true;

  return (
    <AppShell>
      {error && !action && <p role="alert" className="error">{error}</p>}
      {!data ? (!error && <p className="loading">Cargando…</p>) : (
        <div className="stack" style={{ gap: 20 }}>
          <div className="section-head">
            <div>
              <Link to={`/profesor/grupo/${data.exam.groupId}/nota`} className="small">{`← ${data.groupName} · ${data.evaluationName}`}</Link>
              <h1 style={{ marginTop: 4 }}>{data.exam.title}</h1>
              <p className="muted small">
                {`${windowLabel(data.exam)} · ${data.exam.timeLimitS / 60} min · ${data.exam.allowBackspace ? 'se puede borrar' : 'sin borrar'}`}
              </p>
            </div>
            <div className="stack" style={{ alignItems: 'flex-end' }}>
              <span className={`tag ${data.exam.showGrade ? 'ok' : ''}`}>{data.exam.showGrade ? 'Los alumnos ven su nota' : 'Solo tú ves la nota'}</span>
              <div className="row" style={{ gap: 8 }}>
                <button type="button" className="btn" disabled={busy} onClick={toggleShow}>
                  {data.exam.showGrade ? 'Ocultar la nota a los alumnos' : 'Mostrar la nota a los alumnos'}
                </button>
                {!started && <button type="button" className="btn btn-danger" onClick={() => open({ kind: 'delete' })}>Borrar examen</button>}
              </div>
            </div>
          </div>

          <section className="card">
            {data.rows.length === 0 ? <p className="muted">Este grupo aún no tiene alumnos.</p> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Alumno</th><th>Estado</th><th>PPM</th><th>Errores</th><th>Salidas de la ventana</th><th>Nota</th><th><span className="sr-only">Acciones</span></th></tr></thead>
                  <tbody>
                    {data.rows.map((r) => {
                      const measured = r.attempt && r.status !== 'pending';
                      return (
                        <tr key={r.student.id}>
                          <td><strong>{r.student.fullName}</strong></td>
                          <td>{r.reopened && !r.attempt ? 'Reabierto' : STATUS[r.status]}</td>
                          <td>{measured ? Math.round(r.attempt!.ppm) : '—'}</td>
                          <td>{measured ? r.attempt!.errors : '—'}</td>
                          <td>{r.attempt ? (r.attempt.leftWindow.length ? <span className="error">{r.attempt.leftWindow.length}</span> : '0') : '—'}</td>
                          <td>{r.grade === null ? '—' : `${formatGrade(r.grade)}${r.override ? ' (a mano)' : ''}`}</td>
                          <td>
                            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                              {r.attempt && <button type="button" className="btn" onClick={() => open({ kind: 'view', row: r })}>Ver examen</button>}
                              {(r.status === 'submitted' || r.status === 'absent') && !r.reopened && (
                                <button type="button" className="btn" onClick={() => open({ kind: 'reopen', row: r })}>Reabrir</button>
                              )}
                              <button type="button" className="btn" onClick={() => open({ kind: 'grade', row: r })}>Poner nota</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {data && action?.kind === 'view' && (
        <Dialog title={`Examen de ${action.row.student.fullName}`} onClose={() => setAction(null)}>
          <CorrectedExam typed={action.row.attempt?.typed ?? ''} text={data.text} />
          {action.row.override && <p className="muted small">{`Nota a mano: ${formatGrade(action.row.override.grade)} · ${action.row.override.reason}`}</p>}
          <div className="dialog-actions"><button type="button" className="btn btn-primary" onClick={() => setAction(null)}>Cerrar</button></div>
        </Dialog>
      )}
      {data && action?.kind === 'reopen' && (
        <Dialog title={`Reabrir a ${action.row.student.fullName}`} onClose={() => setAction(null)}>
          <p>Podrá hacer el examen otra vez, aunque la franja haya cerrado. Su intento anterior queda anulado, pero no se borra.</p>
          <label className="field"><span>Motivo</span><input value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setAction(null)}>Cancelar</button>
            <button type="button" className="btn btn-primary" disabled={busy || !reason.trim()}
              onClick={() => run(() => reopen(data.exam.id, action.row.student.id, reason))}>Reabrir examen</button>
          </div>
        </Dialog>
      )}
      {data && action?.kind === 'grade' && (
        <Dialog title={`Poner nota a ${action.row.student.fullName}`} onClose={() => setAction(null)}>
          <p className="muted small">La nota a mano sustituye a la calculada y queda en el registro de cambios.</p>
          <label className="field"><span>Nota</span><input inputMode="decimal" value={grade} onChange={(e) => setGrade(e.target.value)} /></label>
          {grade.trim() !== '' && !gradeOk && <p className="error">La nota va de 1 a 10.</p>}
          <label className="field"><span>Motivo</span><input value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setAction(null)}>Cancelar</button>
            <button type="button" className="btn btn-primary" disabled={busy || !gradeOk || !reason.trim()}
              onClick={() => run(() => override(data.exam.id, action.row.student.id, Math.round(g * 100) / 100, reason.trim()))}>Guardar nota</button>
          </div>
        </Dialog>
      )}
      {data && action?.kind === 'delete' && (
        <Dialog title="Borrar examen" onClose={() => setAction(null)}>
          <p>{`¿Borrar el examen "${data.exam.title}"? Nadie lo ha empezado todavía.`}</p>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setAction(null)}>Cancelar</button>
            <button type="button" className="btn btn-danger" disabled={busy}
              onClick={() => run(() => remove(data.exam.id), () => navigate(`/profesor/grupo/${data.exam.groupId}/nota`))}>Borrar</button>
          </div>
        </Dialog>
      )}
    </AppShell>
  );
}
