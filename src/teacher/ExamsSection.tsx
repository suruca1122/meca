import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { examResults, listExams, type Exam, type StudentExamRow } from '../data/exams';
import { listStudents, type Person } from '../data/people';
import { listTexts, type CustomText } from '../data/texts';
import { toSpanishError } from '../lib/errors';
import { LESSONS } from '../practice/lessons';
import EvaluationGrades from './EvaluationGrades';
import ExamDialog from './ExamDialog';
import { windowLabel } from '../lib/madrid';
import type { ExtrasProps } from './GradeConfigPage';

type Data = { exams: Exam[]; students: Person[]; results: Record<string, StudentExamRow[]>; texts: CustomText[] };

function textLabel(e: Exam, texts: CustomText[]): string {
  if (e.source === 'lesson') {
    const l = LESSONS[(e.lessonNumber ?? 1) - 1];
    return `Lección ${e.lessonNumber} · ${l?.exercises[(e.exerciseNumber ?? 1) - 1]?.title ?? ''}`;
  }
  return texts.find((t) => t.id === e.customTextId)?.title ?? 'Texto propio';
}

/** Exámenes de la evaluación y sus notas, bajo la configuración de la nota (bocetos 5 y 6). */
export default function ExamsSection({ group, evaluation, method }: ExtrasProps) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      const [exams, students, texts] = await Promise.all([listExams({ evaluationId: evaluation.id }), listStudents(group.id), listTexts()]);
      const all = await Promise.all(exams.map((e) => examResults(e, students, evaluation.config)));
      setData({ exams, students, texts: texts.filter((t) => t.forExam), results: Object.fromEntries(exams.map((e, i) => [e.id, all[i]])) });
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, [group.id, evaluation.id, evaluation.config]);
  useEffect(() => { void load(); }, [load]);

  const weighted = method === 'weighted';
  return (
    <>
      <section className="card stack" aria-label={`Exámenes de la ${evaluation.name}`}>
        <div className="section-head">
          <h2>{`Exámenes de la ${evaluation.name}`}</h2>
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)} disabled={!data}>+ Nuevo examen</button>
        </div>
        <p className="muted small">Un intento por estudiante · se bloquea copiar y pegar · el profesorado puede reabrir un examen.</p>
        {error && <p role="alert" className="error">{error}</p>}
        {!data ? (!error && <p className="loading">Cargando…</p>) : data.exams.length === 0 ? (
          <p className="muted">Todavía no hay exámenes en esta evaluación.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Examen</th><th>Texto</th><th>Tiempo máx.</th><th>Disponible</th>{weighted && <th>Peso</th>}<th>Nota</th></tr></thead>
              <tbody>
                {data.exams.map((e) => (
                  <tr key={e.id}>
                    <td><Link to={`/profesor/examen/${e.id}`}>{e.title}</Link></td>
                    <td>{textLabel(e, data.texts)}</td>
                    <td>{`${e.timeLimitS / 60} min`}</td>
                    <td>{windowLabel(e)}</td>
                    {weighted && <td>{`${String(e.weight).replace('.', ',')} %`}</td>}
                    <td><span className={`tag ${e.showGrade ? 'ok' : ''}`}>{e.showGrade ? 'La ven' : 'Solo tú'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {data && (
        <EvaluationGrades title={`Notas de la ${evaluation.name}`} students={data.students} exams={data.exams} results={data.results} method={method} />
      )}
      {creating && (
        <ExamDialog evaluation={evaluation} method={method} texts={data?.texts ?? []}
          onClose={() => setCreating(false)} onCreated={() => { setCreating(false); void load(); }} />
      )}
    </>
  );
}
