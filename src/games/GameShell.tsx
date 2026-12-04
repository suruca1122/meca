// Marco común de los minijuegos: inicio, bucle, pausa con Esc, final, guardado, XP y celebración.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { saveGame, type GameId, type GameResult, type NewGame } from '../data/games';
import { todayInMadrid } from '../lib/madrid';
import { useLive, useLiveActivity } from '../live/LiveProvider';
import { achievementsOf, snapshotOf, type Achievement } from '../motivation/celebrate';
import { bestScores, gamesXp } from '../motivation/gamesXp';
import { motivationOf } from '../motivation/summary';
import type { StudentContext } from '../student/context';
import Celebration from '../ui/Celebration';
import { gameInfo } from './catalog';
import type { GameModel } from './types';

type Frame = (cb: (t: number) => void) => () => void;
const rafFrame: Frame = (cb) => {
  let id = 0;
  const loop = (t: number) => { cb(t); id = requestAnimationFrame(loop); };
  id = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(id);
};

const MIN_SAVE_S = 5;
const MAX_S = 1800;

type Props<S> = {
  game: GameId; ctx: StudentContext; model: GameModel<S>; seed: number; render: (s: S) => ReactNode;
  save?: (g: NewGame) => Promise<GameResult>;
  onSaved?: (g: GameResult) => void;
  frame?: Frame;
};

type Phase = 'ready' | 'playing' | 'paused' | 'over';
type Outcome = { score: number; saved: boolean; tooShort: boolean; failed: boolean; xp: number; record: number | null };

export default function GameShell<S>({ game, ctx, model, seed, render, save = saveGame, onSaved, frame = rafFrame }: Props<S>) {
  const info = gameInfo(game);
  useLiveActivity({ kind: 'game', title: info.name });
  const live = useLive();
  const [state, setState] = useState<S>(() => model.start(seed));
  const [phase, setPhase] = useState<Phase>('ready');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [celebrate, setCelebrate] = useState<Achievement[]>([]);
  const [round, setRound] = useState(0);
  const played = useRef(0);
  const area = useRef<HTMLDivElement>(null);

  useEffect(() => { area.current?.focus(); }, [round]);

  useEffect(() => {
    if (phase !== 'playing') return;
    let last: number | null = null;
    return frame((t) => {
      const dt = last === null ? 0 : Math.min(250, t - last);
      last = t;
      if (dt <= 0) return;
      played.current += dt;
      setState((s) => model.tick(s, dt));
    });
  }, [phase, frame, model]);

  useEffect(() => {
    if (phase === 'playing' && model.over(state)) finish(state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, phase]);

  async function finish(s: S) {
    setPhase('over');
    const durationS = Math.min(MAX_S, Math.round(played.current / 1000));
    const score = model.score(s);
    const before = ctx.games;
    const prevBest = bestScores(before)[game] ?? null;
    if (durationS < MIN_SAVE_S) {
      setOutcome({ score, saved: false, tooShort: true, failed: false, xp: 0, record: prevBest });
      return;
    }
    const g: NewGame = { game, score, level: model.level(s), durationS, accuracy: Math.round(model.accuracy(s) * 1000) / 1000 };
    try {
      const saved = await save(g);
      const after = [...before, saved];
      const xp = gamesXp(after) - gamesXp(before);
      setOutcome({ score, saved: true, tooShort: false, failed: false, xp, record: Math.max(prevBest ?? 0, score) });
      const day = todayInMadrid();
      const got = achievementsOf(snapshotOf(motivationOf(ctx, day)), snapshotOf(motivationOf({ ...ctx, games: after }, day)));
      if (prevBest !== null && score > prevBest) got.push({ kind: 'record', text: `¡Nuevo récord en ${info.name}: ${score} puntos!` });
      setCelebrate(got);
      onSaved?.(saved);
    } catch {
      setOutcome({ score, saved: false, tooShort: false, failed: true, xp: 0, record: prevBest });
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (phase === 'over') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (phase === 'playing') setPhase('paused');
      else if (phase === 'paused') setPhase('playing');
      return;
    }
    const ch = e.key === 'Enter' ? '\n' : e.key;
    if (ch.length !== 1 || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (phase === 'ready') {
      setPhase('playing');
      return;
    }
    if (phase !== 'playing') return;
    live.key();
    setState((s) => model.key(s, ch));
  }

  function again() {
    played.current = 0;
    setState(model.start(seed + round + 1));
    setOutcome(null);
    setCelebrate([]);
    setPhase('ready');
    setRound((r) => r + 1);
  }

  return (
    <section className="card stack game">
      <header className="row" style={{ justifyContent: 'space-between' }}>
        <h1>{info.name}</h1>
        <Link to="/alumno/juegos">← Juegos</Link>
      </header>
      {phase !== 'over' && (
        <div ref={area} role="application" aria-label="Zona de juego" tabIndex={0} className="game-area" onKeyDown={onKeyDown}>
          {render(state)}
          {phase === 'ready' && <p className="game-overlay">Pulsa una tecla para empezar</p>}
          {phase === 'paused' && <p className="game-overlay">Pausa · pulsa Esc para seguir</p>}
        </div>
      )}
      {phase === 'over' && outcome && (
        <div className="stack game-end">
          <p className="game-score"><span className="small">Puntuación</span> <strong>{outcome.score}</strong></p>
          {outcome.record !== null && <p>Tu récord: {outcome.record}</p>}
          {outcome.saved && <p className="ok">+{outcome.xp} XP</p>}
          {outcome.tooShort && <p className="small">La partida ha durado menos de 5 segundos: no se guarda.</p>}
          {outcome.failed && <p role="alert" className="error">No se ha podido guardar la partida.</p>}
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={again}>Jugar otra vez</button>
            <Link className="btn" to="/alumno/juegos">Volver a los juegos</Link>
          </div>
        </div>
      )}
      {celebrate.length > 0 && <Celebration achievements={celebrate} avatar={ctx.avatar} onClose={() => setCelebrate([])} />}
    </section>
  );
}
