import { Link } from 'react-router';
import { formatGrade, gradeExercise, type GradeConfig } from '@shared/grade';
import type { AvatarConfig, BoardRow } from '../data/motivation';
import type { PracticeResult } from '../data/practice';
import { bestGrade } from '../motivation/race';
import { VehicleShape } from './AvatarView';

export function raceHeadline(grade: number): string {
  if (grade >= 10) return 'Vas por el 10 · ¡has llegado a la meta!';
  if (grade >= 5) return `Vas por el ${formatGrade(grade)} · ¡ya has pasado el 5!`;
  return `Vas por el ${formatGrade(grade)} · te faltan ${formatGrade(5 - grade)} para el 5`;
}

type Props = {
  evaluationName: string | null; race: { grade: number; best: PracticeResult } | null; config: GradeConfig;
  avatar: AvatarConfig | null; level?: number; board: BoardRow[]; showCars: boolean; next: string | null; nextLabel: string;
};

const X0 = 24;
const X1 = 576;
const xOf = (g: number) => X0 + ((Math.min(10, Math.max(0, g))) / 10) * (X1 - X0);

/** La carrera del 0 al 10 (boceto 1). */
export default function RaceCard({ evaluationName, race, config, avatar, level = 1, board, showCars, next, nextLabel }: Props) {
  const mates = showCars
    ? board.filter((r) => !r.isMe && r.results && r.results.length).map((r) => ({ name: r.shortName, grade: bestGrade(r.results!, config)! }))
    : [];
  const detail = race ? gradeExercise(race.best.ppm, race.best.errors, config) : null;
  return (
    <section className="card stack race-card" aria-labelledby="h-carrera">
      <div className="eyebrow">{`LA CARRERA${evaluationName ? ` · ${evaluationName.toUpperCase()}` : ''}`}</div>
      <h2 id="h-carrera">{race ? raceHeadline(race.grade) : 'Todavía no has salido a la pista'}</h2>
      <svg className="race-track" viewBox="0 0 600 120" role="group" aria-label="Pista del 0 al 10">
        <line x1={X0} x2={X1} y1={70} y2={70} className="race-line" />
        <line x1={xOf(5)} x2={xOf(5)} y1={14} y2={96} className="race-flag pass" />
        <text x={xOf(5) + 4} y={12} className="race-flag-label pass">APROBADO</text>
        <line x1={xOf(10)} x2={xOf(10)} y1={14} y2={96} className="race-flag goal" />
        <text x={xOf(10) - 4} y={12} textAnchor="end" className="race-flag-label goal">META 10</text>
        {Array.from({ length: 11 }, (_, i) => <text key={i} x={xOf(i)} y={114} textAnchor="middle" className="race-tick">{i}</text>)}
        {mates.map((m) => (
          <g key={m.name} role="img" aria-label={`${m.name}: ${formatGrade(m.grade)}`} transform={`translate(${xOf(m.grade) - 13},30)`}>
            <circle cx={13} cy={10} r={11} className="race-mate" />
            <text x={13} y={14} textAnchor="middle" className="race-mate-text">{m.name.split(' ').map((w) => w[0]).join('')}</text>
          </g>
        ))}
        {race && (
          <g role="img" aria-label={`Tú: ${formatGrade(race.grade)}`} transform={`translate(${Math.min(600 - 62, Math.max(0, xOf(race.grade) - 32))},54)`}>
            <VehicleShape config={avatar ?? ({} as AvatarConfig)} level={level} />
          </g>
        )}
      </svg>
      {race && detail ? (
        <p className="small">
          {'Tu posición se calcula con tu mejor práctica: '}<strong>{`${Math.round(race.best.ppm)} PPM · ${race.best.errors} ${race.best.errors === 1 ? 'error' : 'errores'}`}</strong>
          {` (el ${detail.step} admite ${detail.allowed} sin restar). Los exámenes son los que cuentan para la nota.`}
        </p>
      ) : <p className="muted">Haz tu primera práctica para salir a la pista.</p>}
      {next && <div><Link className="btn btn-primary" to={next}>{nextLabel}</Link></div>}
    </section>
  );
}
