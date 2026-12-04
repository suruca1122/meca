import { Link } from 'react-router';
import { formatGrade } from '@shared/grade';
import type { MyExam } from '../data/exams';
import { windowLabel } from '../lib/madrid';

/** Exámenes del alumno en su inicio: disponibles ahora, próximos y hechos. */
export default function ExamsCard({ exams, heading: H = 'h2' }: { exams: MyExam[]; heading?: 'h1' | 'h2' }) {
  const now = exams.filter((e) => e.status === 'available' || e.status === 'in_progress');
  const next = exams.filter((e) => e.status === 'upcoming');
  const done = exams.filter((e) => e.status === 'submitted' || e.status === 'absent').reverse();
  return (
    <section className="card stack" aria-labelledby="h-examenes">
      <H id="h-examenes">Exámenes</H>
      {exams.length === 0 && <p className="muted">No tienes exámenes por ahora.</p>}
      {now.length > 0 && (
        <>
          <h3>Disponibles ahora</h3>
          <ul className="plain-list" aria-label="Disponibles ahora">
            {now.map(({ exam, status }) => (
              <li key={exam.id} className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                <span><strong>{exam.title}</strong> <span className="muted small">{`· ${Math.round(exam.timeLimitS / 60)} min · hasta las ${windowLabel(exam).split('–').pop()}`}</span></span>
                <Link className="btn btn-primary" to={`/alumno/examen/${exam.id}`}>{status === 'in_progress' ? 'Seguir con el examen' : 'Empezar examen'}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {next.length > 0 && (
        <>
          <h3>Próximos</h3>
          <ul className="plain-list" aria-label="Próximos">
            {next.map(({ exam }) => <li key={exam.id}>{`${exam.title} · ${windowLabel(exam)}`}</li>)}
          </ul>
        </>
      )}
      {done.length > 0 && (
        <>
          <h3>Hechos</h3>
          <ul className="plain-list" aria-label="Hechos">
            {done.map(({ exam, status, grade }) => (
              <li key={exam.id} className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                <span>{exam.title}</span>
                {status === 'absent' ? <span className="muted">No presentado</span>
                  : grade != null ? <strong>{formatGrade(grade)}</strong> : <span className="tag">Entregado</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
