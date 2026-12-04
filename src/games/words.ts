// Palabras, letras y documentos para los minijuegos: solo con las teclas de las lecciones abiertas.
import { LESSONS } from '../practice/lessons';
import type { LessonStatus } from '../practice/progress';
import { seededRandom } from '../practice/reinforcement';
import { WORDS } from '../practice/words';

/** Palabras que se pueden escribir con las primeras lecciones (fila guía). */
const EARLY = 'sala salas falda faldas salsa ala alas las da asa asas lada hada hadas gafas gas gala galas haga halla falla fallas llaga algas salga'.split(' ');

const OFFICE = [
  'Factura 245 de mayo', 'Pedido de 30 sillas', 'Recibo de 120 folios', 'Albarán 58 recibido', 'Cita el día 14 a las 10',
  'Envío de 3 cajas', 'Pago de 75 euros', 'Cliente 1032: Ana Ruiz', 'Llamar al 600 123 456', 'Reunión el 22 de marzo',
  'Pedido 87 enviado', 'Presupuesto de 2 mesas', 'Nómina de junio', 'Revisar la factura 19', 'Archivar 40 recibos',
  'Recibí 150 €', 'Descuento del 15 %', 'IVA al 21 %', 'Correo: info@empresa.es', 'Pedido 45/2026', 'Total: 89,90 €',
];

/** Teclas de las lecciones abiertas: letras en minúscula (salvo las mayúsculas de su lección), signos y espacio. */
export function openChars(lessons: LessonStatus[]): Set<string> {
  const out = new Set<string>([' ']);
  for (const l of lessons) {
    if (l.state === 'locked') continue;
    for (const c of LESSONS[l.number - 1].newKeys) out.add(c);
  }
  return out;
}

const writable = (s: string, chars: Set<string>) => [...s].every((c) => chars.has(c));

/** Palabras en minúscula escribibles; si hay menos de 20, se completa con grupos de 2–4 letras. */
export function gameWords(chars: Set<string>): string[] {
  const words = [...new Set([...EARLY, ...WORDS])].filter((w) => w === w.toLowerCase() && writable(w, chars));
  const letters = [...chars].filter((c) => /^[a-zñ]$/.test(c));
  const next = seededRandom(42);
  for (let tries = 0; words.length < 20 && letters.length && tries < 500; tries++) {
    const len = 2 + Math.floor(next() * 3);
    const g = Array.from({ length: len }, () => letters[Math.floor(next() * letters.length)]).join('');
    if (!words.includes(g)) words.push(g);
  }
  return words;
}

/** Teclas sueltas para «Letra a letra». */
export function gameLetters(chars: Set<string>): string[] {
  return [...chars].filter((c) => c !== ' ' && c !== '\n');
}

/** Documentos de «La oficina»: vacío sin números (lección 8). */
export function officeDocs(chars: Set<string>): string[] {
  if (!chars.has('0')) return [];
  return OFFICE.filter((d) => writable(d, chars));
}

/** Frase de unas `length` pulsaciones (±20) con palabras al azar. */
export function phrase(words: string[], next: () => number, length = 120): string {
  const out: string[] = [];
  let size = 0;
  for (let tries = 0; size < length - 20 && tries < 1000; tries++) {
    const w = words[Math.floor(next() * words.length)];
    const add = (out.length ? 1 : 0) + w.length;
    if (size + add > length + 20) continue;
    out.push(w);
    size += add;
  }
  return out.join(' ');
}
