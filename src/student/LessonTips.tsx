import { Link } from 'react-router';
import { LESSONS } from '../practice/lessons';
import { lessonTips } from '../practice/tips';

type Props = {
  lesson: number;
  /** Teclas que más se fallan en esta lección. */
  weakKeys: string[];
  /** Hay datos para un ejercicio de refuerzo (si no, no se ofrece el enlace). */
  canReinforce: boolean;
};

/** Recuadro «Consejos para esta lección», para cuando una lección se resiste. */
export default function LessonTips({ lesson, weakKeys, canReinforce }: Props) {
  const l = LESSONS[lesson - 1];
  return (
    <section className="card stack lesson-tips" aria-labelledby={`consejos-${lesson}`}>
      <h3 id={`consejos-${lesson}`}>Consejos para esta lección</h3>
      <p className="small muted">{`Lección ${lesson}: ${l.title}. Te está costando un poco; es normal. Prueba esto:`}</p>
      <ul>
        {lessonTips(lesson).map((t) => <li key={t}>{t}</li>)}
      </ul>
      {weakKeys.length > 0 && <p>{`Las teclas que más fallas aquí: ${weakKeys.map((k) => `«${k}»`).join(' ')}.`}</p>}
      {canReinforce && <div><Link className="btn" to="/alumno/refuerzo">Practicar mis teclas difíciles</Link></div>}
    </section>
  );
}
