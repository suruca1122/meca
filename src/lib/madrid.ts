// Horas en Madrid (Europe/Madrid), sin dependencias. Los exámenes se programan en hora de Madrid.
import { formatDate } from './format';

const TZ = 'Europe/Madrid';

const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function isoToMadrid(iso: string): { date: string; time: string } {
  const p = Object.fromEntries(parts.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/** 'aaaa-mm-dd' + 'hh:mm' en Madrid → instante ISO (UTC). Prueba los desfases de verano (+2) e invierno (+1). */
export function madridToIso(date: string, time: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, h, mi);
  for (const offset of [2, 1]) {
    const iso = new Date(wall - offset * 3600000).toISOString();
    const back = isoToMadrid(iso);
    if (back.date === date && back.time === time) return iso;
  }
  return new Date(wall - 3600000).toISOString(); // hora que no existe (cambio de hora): se toma la de invierno
}

export function todayInMadrid(): string {
  return isoToMadrid(new Date().toISOString()).date;
}

/** Franja de un examen: «12 feb 2027 · 10:00–11:00». */
export function windowLabel(exam: { opensAt: string; closesAt: string }): string {
  const a = isoToMadrid(exam.opensAt);
  const b = isoToMadrid(exam.closesAt);
  return `${formatDate(exam.opensAt)} · ${a.time}–${b.date === a.date ? b.time : `${formatDate(exam.closesAt)} ${b.time}`}`;
}
