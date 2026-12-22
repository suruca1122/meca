import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import type { GameId, GameResult } from '../data/games';
import { toSpanishError } from '../lib/errors';
import { GAMES } from '../games/catalog';
import GameShell from '../games/GameShell';
import { lettersGame } from '../games/letters';
import LettersView from '../games/LettersGame';
import { defenseGame } from '../games/defense';
import DefenseView from '../games/DefenseGame';
import { ghostGame, ghostPpmFor } from '../games/ghost';
import GhostView from '../games/GhostGame';
import { officeGame } from '../games/office';
import OfficeView from '../games/OfficeGame';
import { rainGame } from '../games/rain';
import RainView from '../games/RainGame';
import { gameLetters, gameWords, officeDocs, openChars } from '../games/words';
import { lessonProgress } from '../practice/progress';
import { motivationOf } from '../motivation/summary';
import { todayInMadrid } from '../lib/madrid';
import AppShell from '../ui/AppShell';
import { loadStudentContext, type StudentContext } from './context';

type Shell = { ctx: StudentContext; seed: number; onSaved: (g: GameResult) => void };

/** Monta el juego pedido con las teclas abiertas del alumno; null si aún no existe. */
function buildGame(id: GameId, chars: Set<string>, p: Shell): ReactNode {
  switch (id) {
    case 'letters': return <GameShell key={id} game={id} {...p} model={lettersGame(gameLetters(chars))} render={(s) => <LettersView s={s} />} />;
    case 'rain': return <GameShell key={id} game={id} {...p} model={rainGame(gameWords(chars))} render={(s) => <RainView s={s} />} />;
    case 'defense': return <GameShell key={id} game={id} {...p} model={defenseGame(gameWords(chars))} render={(s) => <DefenseView s={s} />} />;
    case 'ghost': {
      const level = motivationOf(p.ctx, todayInMadrid()).level.level;
      return (
      <GameShell key={id} game={id} {...p} model={ghostGame(gameWords(chars), ghostPpmFor(p.ctx.games, p.ctx.results, p.ctx.settings.minAccuracy))}
        render={(s) => <GhostView s={s} avatar={p.ctx.avatar} level={level} />} />
      );
    }
    case 'office': return <GameShell key={id} game={id} {...p} model={officeGame(officeDocs(chars))} render={(s) => <OfficeView s={s} />} />;
    default: return null;
  }
}

/** Un minijuego (ruta `/alumno/juegos/:game`). */
export default function GamePage({ load = loadStudentContext }: { load?: () => Promise<StudentContext> }) {
  const { game } = useParams();
  const [ctx, setCtx] = useState<StudentContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seed] = useState(() => Date.now() % 1_000_000);
  useEffect(() => { load().then(setCtx).catch((e) => setError(toSpanishError(e))); }, [load]);
  const info = GAMES.find((g) => g.id === game);
  const lessons = useMemo(() => (ctx ? lessonProgress(ctx.results, ctx.unlockedUpTo, ctx.passRule ?? ctx.settings.minAccuracy) : []), [ctx]);
  // Las teclas se fijan al cargar: no cambian a mitad de partida aunque se guarde una.
  const chars = useMemo(() => openChars(lessons), [lessons.map((l) => l.state).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const onSaved = (g: GameResult) => setCtx((c) => (c ? { ...c, games: [...c.games, g] } : c));
  const view = useMemo(() => (ctx && info ? buildGame(info.id, chars, { ctx, seed, onSaved }) : null), [ctx, info, chars, seed]);

  let problem: string | null = null;
  if (!info) problem = 'Este juego no existe.';
  else if (ctx && lessons[info.minLesson - 1]?.state === 'locked') problem = `Se abre con la lección ${info.minLesson}`;
  else if (ctx && !view) problem = 'Este juego aún no está disponible.';

  return (
    <AppShell>
      {error && <p role="alert" className="error">{error}</p>}
      {!ctx && !error && <p className="loading">Cargando…</p>}
      {ctx && problem && (
        <section className="card stack"><p>{problem}</p><Link to="/alumno/juegos">Volver a los juegos</Link></section>
      )}
      {ctx && !problem && view}
    </AppShell>
  );
}
