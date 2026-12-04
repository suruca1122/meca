import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { GameId } from '../data/games';
import { toSpanishError } from '../lib/errors';
import { GAMES } from '../games/catalog';
import GameShell from '../games/GameShell';
import { lettersGame } from '../games/letters';
import LettersView from '../games/LettersGame';
import { gameLetters, openChars } from '../games/words';
import { lessonProgress } from '../practice/progress';
import AppShell from '../ui/AppShell';
import { loadStudentContext, type StudentContext } from './context';

/** Un minijuego: elige el modelo con las teclas abiertas del alumno. */
export default function GamePage({ load = loadStudentContext }: { load?: () => Promise<StudentContext> }) {
  const { game } = useParams();
  const [ctx, setCtx] = useState<StudentContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seed] = useState(() => Date.now() % 1_000_000);
  useEffect(() => { load().then(setCtx).catch((e) => setError(toSpanishError(e))); }, [load]);
  const info = GAMES.find((g) => g.id === game);
  const lessons = useMemo(() => (ctx ? lessonProgress(ctx.results, ctx.unlockedUpTo) : []), [ctx]);
  const chars = useMemo(() => openChars(lessons), [lessons]);
  const model = useMemo(() => {
    if (info?.id === 'letters') return lettersGame(gameLetters(chars));
    return null;
  }, [info, chars]);

  let problem: string | null = null;
  if (!info) problem = 'Este juego no existe.';
  else if (ctx && lessons[info.minLesson - 1]?.state === 'locked') problem = `Se abre con la lección ${info.minLesson}`;
  else if (ctx && !model) problem = 'Este juego aún no está disponible.';

  const onSaved = (g: Parameters<NonNullable<React.ComponentProps<typeof GameShell>['onSaved']>>[0]) =>
    setCtx((c) => (c ? { ...c, games: [...c.games, g] } : c));

  return (
    <AppShell>
      {error && <p role="alert" className="error">{error}</p>}
      {!ctx && !error && <p className="loading">Cargando…</p>}
      {ctx && problem && (
        <section className="card stack"><p>{problem}</p><Link to="/alumno/juegos">Volver a los juegos</Link></section>
      )}
      {ctx && !problem && info?.id === 'letters' && model && (
        <GameShell game={info.id as GameId} ctx={ctx} model={model as ReturnType<typeof lettersGame>} seed={seed} onSaved={onSaved}
          render={(s) => <LettersView s={s} />} />
      )}
    </AppShell>
  );
}
