import { evaluationGrade, formatGrade, type EvalMethod } from '@shared/grade';
import type { Exam, StudentExamRow } from '../data/exams';
import type { Person } from '../data/people';
import { METHOD_NAMES } from './methods';

type Props = { title: string; students: Person[]; exams: Exam[]; results: Record<string, StudentExamRow[]>; method: EvalMethod };

/** Una fila por alumno, una columna por examen y la nota final con el método elegido (apartado 5.3). */
export default function EvaluationGrades({ title, students, exams, results, method }: Props) {
  return (
    <section className="card stack" aria-label={title}>
      <h2>{title}</h2>
      <p className="muted small">{`Nota final: ${METHOD_NAMES[method].toLowerCase()} de los exámenes hechos. Los no presentados no cuentan.`}</p>
      {students.length === 0 || exams.length === 0 ? (
        <p className="muted">{exams.length === 0 ? 'Todavía no hay exámenes en esta evaluación.' : 'Este grupo aún no tiene estudiantes.'}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Estudiante</th>{exams.map((e) => <th key={e.id}>{e.title}</th>)}<th>Nota final</th></tr></thead>
            <tbody>
              {students.map((s) => {
                const cells = exams.map((e) => results[e.id]?.find((r) => r.student.id === s.id) ?? null);
                const final = evaluationGrade(exams.map((e, i) => ({ grade: cells[i]?.grade ?? null, weight: e.weight, opensAt: e.opensAt })), method);
                return (
                  <tr key={s.id}>
                    <td>{s.fullName}</td>
                    {cells.map((c, i) => (
                      <td key={exams[i].id}>{c?.grade != null ? formatGrade(c.grade) : c?.status === 'absent' ? 'No presentado' : '—'}</td>
                    ))}
                    <td><strong>{final === null ? '—' : formatGrade(final)}</strong></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
