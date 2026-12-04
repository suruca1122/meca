import { Link } from 'react-router';
import { formatGrade, type GradeConfig } from '@shared/grade';
import AccountActions from '../admin/AccountActions';
import type { Exam, StudentExamRow } from '../data/exams';
import type { Person } from '../data/people';
import type { PracticeResult } from '../data/practice';
import { formatDate } from '../lib/format';
import Keyboard from '../practice/Keyboard';
import { countable, DEFAULT_MIN_ACCURACY } from '../practice/quality';
import RecentResults from '../student/RecentResults';
import PpmChart from './PpmChart';

/** Fallos por carácter de un conjunto de prácticas. */
export function sumKeyErrors(results: PracticeResult[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of results) for (const [k, n] of Object.entries(r.keyErrors ?? {})) out[k] = (out[k] ?? 0) + n;
  return out;
}

/** Puntos de la gráfica, de la práctica más antigua a la más reciente. */
export function chartPoints(results: PracticeResult[]) {
  return [...results].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((r) => ({ label: formatDate(r.createdAt).slice(0, 5), ppm: r.ppm, errors: r.errors }));
}

type Props = {
  student: Person; results: PracticeResult[]; config: GradeConfig;
  exams: Exam[]; examRows: Record<string, StudentExamRow[]>; onChanged: () => void;
  /** Nivel de piloto (plan 5). */
  level?: number;
  /** Precisión mínima del grupo: la gráfica y las teclas solo usan las prácticas que cuentan. */
  minAccuracy?: number;
};

/** Ficha lateral del alumno en el panel del grupo (boceto 3). `results`: sus prácticas de la evaluación. */
export default function StudentAside({ student, results, config, exams, examRows, onChanged, level, minAccuracy = DEFAULT_MIN_ACCURACY }: Props) {
  const recent = [...results].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const counted = countable(results, minAccuracy);
  const last10 = countable(recent, minAccuracy).slice(0, 10);
  return (
    <aside className="card stack student-aside" aria-label={`Ficha de ${student.fullName}`}>
      <div>
        <h2>{student.fullName}</h2>
        <div className="muted small">{`Usuario: ${student.username}${level ? ` · Piloto nivel ${level}` : ''}`}</div>
      </div>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}><AccountActions person={student} onChanged={onChanged} /></div>
      <section className="stack" style={{ gap: 6 }}>
        <h3>Evolución (últimas 10 prácticas)</h3>
        <PpmChart points={chartPoints(last10)} target={config.minPpm[4]} />
      </section>
      <section className="stack" style={{ gap: 6 }}>
        <h3>Teclas que más falla</h3>
        <Keyboard next={undefined} heat={sumKeyErrors(counted)} />
      </section>
      <section className="stack" style={{ gap: 6 }}>
        <h3>Últimas prácticas</h3>
        <RecentResults results={recent.slice(0, 10)} minAccuracy={minAccuracy} caption="Últimas prácticas" empty="Todavía no ha practicado en esta evaluación." review compact />
      </section>
      <section className="stack" style={{ gap: 6 }}>
        <h3>Exámenes de la evaluación</h3>
        {exams.length === 0 ? <p className="muted">Todavía no hay exámenes.</p> : (
          <ul className="plain-list">
            {exams.map((e) => {
              const r = examRows[e.id]?.find((x) => x.student.id === student.id);
              const value = r?.grade != null ? formatGrade(r.grade) : r?.status === 'absent' ? 'No presentado' : 'Pendiente';
              return (
                <li key={e.id} className="row" style={{ justifyContent: 'space-between' }}>
                  <span>{e.title}</span><span className="muted small">{`${Math.round(e.timeLimitS / 60)} min · ${formatDate(e.opensAt)}`}</span>
                  <strong>{value}</strong>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <Link to={`/profesor/alumno/${student.id}`}>Ver todas las prácticas y exámenes →</Link>
    </aside>
  );
}
