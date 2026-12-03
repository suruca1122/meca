import { Link } from 'react-router';
import { LESSONS } from '../practice/lessons';
import type { LessonStatus } from '../practice/progress';

const LABELS = { passed: 'Superada ✓', open: 'Abierta', locked: 'Cerrada 🔒' } as const;

/** Las 20 lecciones con su estado, dicho con texto y no solo con color. */
export default function LessonMap({ statuses }: { statuses: LessonStatus[] }) {
  return (
    <ol className="lesson-map">
      {statuses.map((s) => {
        const lesson = LESSONS[s.number - 1];
        const next = lesson.exercises.findIndex((_, i) => !s.passedExercises.includes(i + 1)) + 1 || 1;
        const body = (
          <>
            <span className="lesson-num">{s.number}</span>
            <span className="lesson-title">{lesson.title}</span>
            <span className="lesson-state small">{LABELS[s.state]}</span>
          </>
        );
        return (
          <li key={s.number} className={`lesson-card ${s.state}`}>
            {s.state === 'locked' ? <div className="lesson-inner">{body}</div> : <Link className="lesson-inner" to={`/alumno/leccion/${s.number}/${next}`}>{body}</Link>}
          </li>
        );
      })}
    </ol>
  );
}
