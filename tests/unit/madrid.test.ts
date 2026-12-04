import { isoToMadrid, madridToIso, todayInMadrid } from '../../src/lib/madrid';

test('una hora de Madrid en horario de verano es UTC+2', () => {
  expect(madridToIso('2027-03-29', '10:00')).toBe('2027-03-29T08:00:00.000Z');
});

test('una hora de Madrid en horario de invierno es UTC+1', () => {
  expect(madridToIso('2026-12-04', '10:00')).toBe('2026-12-04T09:00:00.000Z');
});

test('el día del cambio de hora', () => {
  expect(madridToIso('2027-03-28', '10:00')).toBe('2027-03-28T08:00:00.000Z');
  expect(madridToIso('2026-10-25', '10:00')).toBe('2026-10-25T09:00:00.000Z');
});

test('isoToMadrid es la inversa', () => {
  expect(isoToMadrid('2027-03-29T08:00:00.000Z')).toEqual({ date: '2027-03-29', time: '10:00' });
  expect(isoToMadrid(madridToIso('2026-12-31', '23:30'))).toEqual({ date: '2026-12-31', time: '23:30' });
});

test('todayInMadrid tiene formato aaaa-mm-dd', () => {
  expect(todayInMadrid()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
