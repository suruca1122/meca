import { act, render } from '@testing-library/react';
import { vi } from 'vitest';
import { LiveProvider, useLiveActivity, type LiveConn } from '../../src/live/LiveProvider';
import { createLiveSession } from '../../src/live/session';
import type { LiveStatus } from '../../src/live/types';

vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ profile: { id: 'ana', role: 'student' } }) }));

function fakeConn() {
  const sent: LiveStatus[] = [];
  let watchers: (n: number) => void = () => {};
  const conn: LiveConn = { send: (s) => sent.push(s), onWatchers: (cb) => { watchers = cb; }, close: vi.fn() };
  return { conn, sent, setWatchers: (n: number) => act(() => watchers(n)) };
}

function Lesson() {
  useLiveActivity({ kind: 'lesson', lesson: 2, exercise: 1, total: 5 });
  return <p>lección</p>;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test('no envía nada si no hay profesor presente', async () => {
  const f = fakeConn();
  const session = createLiveSession();
  render(<LiveProvider open={() => f.conn} session={session}><Lesson /></LiveProvider>);
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  session.exerciseDone({ title: 'x', ppm: 1, errors: 0, passed: true });
  expect(f.sent).toEqual([]);
});

test('con profesor presente envía cada 10 s y al terminar un ejercicio', async () => {
  const f = fakeConn();
  const session = createLiveSession();
  const { unmount } = render(<LiveProvider open={() => f.conn} session={session}><Lesson /></LiveProvider>);
  f.setWatchers(1);
  expect(f.sent).toHaveLength(1); // al llegar el profesor
  expect(f.sent[0]).toMatchObject({ studentId: 'ana', activity: { kind: 'lesson', lesson: 2 } });
  await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
  expect(f.sent).toHaveLength(2);
  act(() => session.exerciseDone({ title: 'Lección 2 · ej. 1', ppm: 80, errors: 1, passed: true }));
  expect(f.sent).toHaveLength(3);
  expect(f.sent[2].exercisesToday).toHaveLength(1);
  f.setWatchers(0);
  await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  expect(f.sent).toHaveLength(3);
  unmount();
  expect(f.conn.close).toHaveBeenCalled();
});
