import { describe, expect, test } from 'vitest';
import {
  accuracyOf, finalStanding, netPpm, newScreenCode, notYetRun, rank, repeatText, roundPhase, topN, type Score,
} from '@shared/competition';

const s = (studentId: string, net: number, accuracy = 1, errors = 0, disqualified = false): Score =>
  ({ studentId, netPpm: net, accuracy, errors, disqualified });

describe('netPpm y precisión', () => {
  test('resta 5 pulsaciones por error', () => {
    expect(netPpm(300, 2, 60_000)).toBe(290);
    expect(netPpm(10, 5, 60_000)).toBe(0);
    expect(netPpm(100, 0, 0)).toBe(0);
  });
  test('precisión', () => {
    expect(accuracyOf(0, 0)).toBe(1);
    expect(accuracyOf(100, 5)).toBe(0.95);
  });
});

describe('texto y código', () => {
  test('repite el texto', () => {
    expect(repeatText('asdf', 12)).toBe('asdf asdf asdf');
    expect(repeatText('', 10)).toBe('');
    expect(repeatText('asdf jklñ', 3)).toBe('asdf jklñ');
  });
  test('código de pantalla', () => {
    expect(newScreenCode(() => 0)).toBe('AAAAAA');
    for (let i = 0; i < 200; i++) expect(newScreenCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
});

test('fase de la ronda', () => {
  const r = { startsAt: '2026-01-01T00:00:10.000Z', endsAt: '2026-01-01T00:01:10.000Z' };
  const t = (iso: string) => Date.parse(iso);
  expect(roundPhase({ startsAt: null, endsAt: null }, Date.now())).toBe('ready');
  expect(roundPhase(r, t('2026-01-01T00:00:05.000Z'))).toBe('countdown');
  expect(roundPhase(r, t('2026-01-01T00:00:10.000Z'))).toBe('racing');
  expect(roundPhase(r, t('2026-01-01T00:01:10.000Z'))).toBe('finished');
});

describe('clasificación', () => {
  test('ordena por PPM netas, precisión y errores', () => {
    const r = rank([s('a', 200, 0.95), s('b', 210), s('c', 200, 0.98)]);
    expect(r.map((x) => [x.studentId, x.position])).toEqual([['b', 1], ['c', 2], ['a', 3]]);
  });
  test('los empates comparten puesto', () => {
    const r = rank([s('a', 300), s('b', 200, 0.9, 3), s('c', 200, 0.9, 3), s('d', 100)]);
    expect(r.map((x) => x.position)).toEqual([1, 2, 2, 4]);
  });
  test('sin descalificados', () => {
    expect(rank([s('a', 300, 1, 0, true), s('b', 100)]).map((x) => [x.studentId, x.position])).toEqual([['b', 1]]);
  });
});

describe('resultado final', () => {
  const rounds = [
    { position: 1, entries: [s('a', 150), s('b', 170), s('c', 120)] },
    { position: 2, entries: [s('a', 180), s('b', 160)] },
  ];
  test('la última ronda decide', () => {
    expect(finalStanding(rounds, 'last_round').map((x) => [x.studentId, x.position])).toEqual([['a', 1], ['b', 2]]);
  });
  test('la mejor marca', () => {
    expect(finalStanding(rounds, 'best').map((x) => [x.studentId, x.netPpm, x.position])).toEqual([['a', 180, 1], ['b', 170, 2], ['c', 120, 3]]);
  });
  test('sin rondas', () => {
    expect(finalStanding([], 'best')).toEqual([]);
  });
});

test('los N primeros incluyen los empatados', () => {
  expect(topN([s('a', 300), s('b', 200), s('c', 100)], 2)).toEqual(['a', 'b']);
  expect(topN([s('a', 300), s('b', 200), s('c', 200), s('d', 100)], 2)).toEqual(['a', 'b', 'c']);
});

test('los que no han corrido todavía', () => {
  expect(notYetRun(['a', 'b', 'c'], [{ entries: [{ studentId: 'a' }] }])).toEqual(['b', 'c']);
});
