import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { listMyRounds, type MyRound } from '../data/competitions';

/** Aviso en el inicio cuando la persona corre en una ronda que aún no ha terminado. */
export default function CompetitionCard({ load = listMyRounds }: { load?: () => Promise<MyRound[]> }) {
  const [rounds, setRounds] = useState<MyRound[]>([]);
  useEffect(() => {
    let alive = true;
    const get = () => load().then((r) => alive && setRounds(r)).catch(() => {});
    void get();
    const t = setInterval(get, 15_000);
    return () => { alive = false; clearInterval(t); };
  }, [load]);
  if (rounds.length === 0) return null;
  const { round, competitionName } = rounds[0];
  return (
    <section className="card competition-card row" style={{ justifyContent: 'space-between', alignItems: 'center' }} aria-label="Competición">
      <strong>{`Competición: ${competitionName} · ${round.name}`}</strong>
      <Link className="btn btn-primary" to={`/alumno/competicion/${round.id}`}>Entrar</Link>
    </section>
  );
}
