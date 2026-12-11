import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { finalStanding, rank, roundPhase } from '@shared/competition';
import { getBoard, type Board, type BoardRider } from '../data/competitions';
import { formatTime } from '../practice/StatsBar';
import Countdown from './Countdown';
import Podium from './Podium';
import Track, { type PlacedRider } from './Track';
import { pollDelay, skewFrom, useServerNow } from './useServerClock';

const withId = (r: BoardRider) => ({ ...r, studentId: String(r.key) });

/** Ordena para la pista: clasificación por PPM netas, y quien no se ha conectado, al final. */
function place(riders: BoardRider[]): PlacedRider[] {
  const ranked = rank(riders.filter((r) => r.status !== 'absent').map(withId));
  const absent = riders.filter((r) => r.status === 'absent').map((r, i) => ({ ...withId(r), position: ranked.length + 1 + i }));
  return [...ranked, ...absent];
}

function roundLabel(r: NonNullable<Board['round']>): string {
  if (r.total <= 1) return r.name;
  return /^Ronda \d+$/.test(r.name) ? `${r.name} de ${r.total}` : `${r.name} · ronda ${r.number} de ${r.total}`;
}

/** Pantalla para el público (sin sesión): cuenta atrás, carrera, podio de la ronda y clasificación final. */
export default function ScreenPage({ load = getBoard }: { load?: (code: string) => Promise<Board | null> }) {
  const { code = '' } = useParams();
  const [board, setBoard] = useState<Board | null | undefined>(undefined);
  const [skew, setSkew] = useState(0);
  const [offline, setOffline] = useState(false);
  const now = useServerNow(skew);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const pollRef = useRef<() => Promise<void>>(async () => {});
  const poll = useCallback(async () => {
    let next = 5000;
    try {
      const sent = Date.now();
      const b = await load(code);
      const received = Date.now();
      setBoard(b);
      setOffline(false);
      if (b) {
        const s = skewFrom(b.serverNow, sent, received);
        setSkew(s);
        const serverNow = received + s;
        const phase = b.round ? roundPhase(b.round, serverNow) : 'none';
        next = b.finished ? 30_000 : pollDelay(phase, b.round?.startsAt ? Date.parse(b.round.startsAt) - serverNow : null);
      } else next = 30_000;
    } catch {
      setOffline(true);
    }
    timer.current = setTimeout(() => void pollRef.current(), next);
  }, [code, load]);
  useEffect(() => { pollRef.current = poll; }, [poll]);

  useEffect(() => {
    void poll();
    return () => clearTimeout(timer.current);
  }, [poll]);

  const fullscreen = () => void document.documentElement.requestFullscreen?.().catch(() => {});

  if (board === undefined) return <main className="screen"><p className="screen-wait">Cargando…</p></main>;
  if (board === null) return <main className="screen"><p className="screen-wait">Esa pantalla no existe</p></main>;

  const r = board.round;
  const phase = r ? roundPhase(r, now) : 'none';
  let body;
  if (board.finished && board.final) {
    const rounds = [...new Set(board.final.map((f) => f.round))].map((position) => ({
      position, entries: board.final!.filter((f) => f.round === position).map(withId),
    }));
    body = <Podium title="Clasificación final" rows={finalStanding(rounds, board.scoring)} />;
  } else if (!r) {
    body = <p className="screen-wait">Esperando la primera ronda</p>;
  } else if (phase === 'ready') {
    body = (
      <div className="screen-ready stack">
        <p className="screen-wait">Esperando la salida</p>
        <p className="screen-sub">{`${r.riders.length} ${r.riders.length === 1 ? 'participante' : 'participantes'}`}</p>
        {board.centres.length > 0 && <p className="muted">{board.centres.join(' · ')}</p>}
      </div>
    );
  } else if (phase === 'countdown' || (phase === 'racing' && now - Date.parse(r.startsAt!) < 1000)) {
    body = <Countdown msLeft={Date.parse(r.startsAt!) - now} />;
  } else if (phase === 'racing') {
    body = <Track riders={place(r.riders)} />;
  } else {
    body = <Podium title={`Resultado · ${r.name}`} rows={place(r.riders).filter((x) => x.status !== 'absent')} />;
  }

  return (
    <main className="screen">
      <header className="screen-head">
        <div>
          <h1 className="screen-name">{board.name}</h1>
          {r && !board.finished && <p className="screen-sub">{roundLabel(r)}</p>}
        </div>
        {phase === 'racing' && r?.endsAt && <p className="screen-clock">{`Quedan ${formatTime(Math.max(0, Date.parse(r.endsAt) - now))}`}</p>}
        <button type="button" className="btn screen-full" onClick={fullscreen}>Pantalla completa</button>
      </header>
      {offline && <p className="banner warn">Sin conexión con el servidor; se reintenta…</p>}
      {body}
    </main>
  );
}
