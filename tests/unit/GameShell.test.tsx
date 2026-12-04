import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import GameShell from '../../src/games/GameShell';
import type { GameModel } from '../../src/games/types';
import type { GameResult, NewGame } from '../../src/data/games';
import { gr } from './games/fixtures';
import { studentCtx } from './studentCtx';

type S = { score: number; elapsed: number; dead: boolean };
const model: GameModel<S> = {
  start: () => ({ score: 0, elapsed: 0, dead: false }),
  tick: (s, dt) => ({ ...s, elapsed: s.elapsed + dt }),
  key: (s, ch) => (ch === 'x' ? { ...s, dead: true } : { ...s, score: s.score + 1 }),
  over: (s) => s.dead,
  score: (s) => s.score,
  level: () => 0,
  accuracy: () => 0.9,
};

function setup(games: GameResult[] = []) {
  let step: ((t: number) => void) | null = null;
  let t = 0;
  const frame = (cb: (t: number) => void) => { step = cb; return () => { step = null; }; };
  // El bucle recorta cada paso a 250 ms (pestañas en segundo plano): se avanza de 100 en 100.
  const advance = (ms: number) => act(() => {
    if (ms === 0) step?.(t);
    for (let left = ms; left > 0; left -= 100) { t += Math.min(100, left); step?.(t); }
  });
  const save = vi.fn((g: NewGame) => Promise.resolve(gr(g.game, new Date().toISOString(), g)));
  render(
    <MemoryRouter>
      <GameShell game="letters" ctx={studentCtx({ games })} model={model} seed={1} frame={frame} save={save}
        render={(s) => <p>Llevas {s.score}</p>} />
    </MemoryRouter>,
  );
  const area = screen.getByRole('application', { name: 'Zona de juego' });
  const press = (key: string) => fireEvent.keyDown(area, { key });
  return { advance, press, save };
}

test('una tecla empieza, Esc pausa y al acabar guarda la partida una vez', async () => {
  const { advance, press, save } = setup();
  expect(screen.getByText('Pulsa una tecla para empezar')).toBeInTheDocument();
  press('a');
  advance(0);
  advance(3000);
  press('Escape');
  expect(screen.getByText('Pausa · pulsa Esc para seguir')).toBeInTheDocument();
  advance(60_000); // en pausa no cuenta
  press('Escape');
  advance(0);
  advance(3000);
  press('a');
  press('a');
  press('x');
  expect(await screen.findByText('+1 XP')).toBeInTheDocument();
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledWith({ game: 'letters', score: 2, level: 0, durationS: 6, accuracy: 0.9 });
  expect(screen.getByRole('button', { name: 'Jugar otra vez' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Volver a los juegos' })).toHaveAttribute('href', '/alumno/juegos');
});

test('una partida de menos de 5 s no se guarda', async () => {
  const { advance, press, save } = setup();
  press('a');
  advance(0);
  advance(3000);
  press('x');
  expect(await screen.findByText('La partida ha durado menos de 5 segundos: no se guarda.')).toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
});

test('batir el récord del juego se celebra', async () => {
  const { advance, press } = setup([gr('letters', '2026-12-01T10:00:00Z', { score: 1 })]);
  press('a');
  advance(0);
  advance(6000);
  press('a');
  press('a');
  press('x');
  expect(await screen.findByText('¡Nuevo récord en Letra a letra: 2 puntos!')).toBeInTheDocument();
  expect(screen.getByText('Tu récord: 2')).toBeInTheDocument();
});
