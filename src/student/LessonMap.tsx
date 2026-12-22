import { Link } from 'react-router';
import { LESSONS } from '../practice/lessons';
import type { PracticeResult } from '../data/practice';
import type { LessonStatus, PassRule } from '../practice/progress';
import { lessonWeakKeys, resists } from '../practice/tips';
import LessonTips from './LessonTips';

const LABELS = { passed: 'Superada ✓', open: 'Abierta', locked: 'Cerrada 🔒' } as const;

type Props = {
  statuses: LessonStatus[];
  /** Con los resultados y la regla, el mapa da consejos para la primera lección abierta que se resiste. */
  results?: (Pick<PracticeResult, 'source' | 'lessonNumber' | 'exerciseNumber' | 'accuracy' | 'ppm' | 'createdAt'> & Partial<Pick<PracticeResult, 'keyErrors'>>)[];
  rule?: number | PassRule;
  canReinforce?: boolean;
};

/** Las 20 lecciones con su estado, dicho con texto y no solo con color. */
export default function LessonMap({ statuses, results, rule, canReinforce = false }: Props) {
  const stuck = results && rule !== undefined
    ? statuses.find((s) => s.state === 'open' && resists(results, s.number, rule))?.number ?? null
    : null;
  return (
    <>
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
    {stuck !== null && results && (
      <LessonTips lesson={stuck} weakKeys={lessonWeakKeys(results.map((r) => ({ keyErrors: {}, ...r })), stuck)} canReinforce={canReinforce} />
    )}
    </>
  );
}
