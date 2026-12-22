import { Link } from 'react-router';
import type { PracticeResult } from '../data/practice';
import { LESSONS } from '../practice/lessons';
import { exerciseVerdict, type PassRule } from '../practice/progress';

type Props = {
  lesson: number;
  results: Pick<PracticeResult, 'source' | 'lessonNumber' | 'accuracy' | 'ppm' | 'createdAt'>[];
  rule: number | PassRule;
};

/** Enhorabuena al superar una lección: su resumen y lo que viene después. */
export default function LessonCongrats({ lesson, results, rule }: Props) {
  const l = LESSONS[lesson - 1];
  const next = LESSONS[lesson];
  const good = results.filter((r) => r.source === 'lesson' && r.lessonNumber === lesson && exerciseVerdict(r, rule).passed);
  const best = Math.max(0, ...good.map((r) => r.ppm));
  const accuracy = good.length ? good.reduce((a, r) => a + r.accuracy, 0) / good.length : 0;
  return (
    <section className="card stack lesson-congrats" aria-labelledby="enhorabuena">
      <h3 id="enhorabuena">¡Enhorabuena!</h3>
      <p>{`Has superado la lección ${lesson}: ${l.title}.`}</p>
      {good.length > 0 && (
        <ul className="row small">
          <li>{`Tu mejor marca: ${Math.round(best)} PPM`}</li>
          <li>{`Precisión media: ${Math.round(accuracy * 100)} %`}</li>
        </ul>
      )}
      {next ? (
        <>
          <p>{`En la siguiente lección: ${next.title} — ${next.description}`}</p>
          <div><Link className="btn btn-primary" to={`/alumno/leccion/${next.number}/1`}>{`Empezar la lección ${next.number}`}</Link></div>
        </>
      ) : (
        <p>Has terminado todas las lecciones.</p>
      )}
    </section>
  );
}
