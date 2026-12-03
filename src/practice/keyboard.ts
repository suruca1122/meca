// Teclado español (España, ISO) con el dedo de cada tecla, para el teclado en pantalla.

export type Finger =
  | 'meñique-izq' | 'anular-izq' | 'corazón-izq' | 'índice-izq' | 'pulgar'
  | 'índice-der' | 'corazón-der' | 'anular-der' | 'meñique-der';

export type KeyCap = { key: string; label: string; finger: Finger; width?: number };

export const FINGER_NAMES: Record<Finger, string> = {
  'meñique-izq': 'meñique izquierdo', 'anular-izq': 'anular izquierdo', 'corazón-izq': 'corazón izquierdo',
  'índice-izq': 'índice izquierdo', pulgar: 'pulgar', 'índice-der': 'índice derecho', 'corazón-der': 'corazón derecho',
  'anular-der': 'anular derecho', 'meñique-der': 'meñique derecho',
};

const k = (key: string, finger: Finger, label = key, width?: number): KeyCap => ({ key, label, finger, width });

export const ROWS: KeyCap[][] = [
  [
    k('º', 'meñique-izq'), k('1', 'meñique-izq'), k('2', 'anular-izq'), k('3', 'corazón-izq'), k('4', 'índice-izq'),
    k('5', 'índice-izq'), k('6', 'índice-der'), k('7', 'índice-der'), k('8', 'corazón-der'), k('9', 'anular-der'),
    k('0', 'meñique-der'), k("'", 'meñique-der'), k('¡', 'meñique-der'), k('Borrar', 'meñique-der', '⌫ Borrar', 2),
  ],
  [
    k('Tab', 'meñique-izq', 'Tab', 1.5), k('q', 'meñique-izq'), k('w', 'anular-izq'), k('e', 'corazón-izq'), k('r', 'índice-izq'),
    k('t', 'índice-izq'), k('y', 'índice-der'), k('u', 'índice-der'), k('i', 'corazón-der'), k('o', 'anular-der'),
    k('p', 'meñique-der'), k('`', 'meñique-der'), k('+', 'meñique-der'), k('Intro', 'meñique-der', '↵ Intro', 1.5),
  ],
  [
    k('Bloq', 'meñique-izq', 'Bloq Mayús', 1.75), k('a', 'meñique-izq'), k('s', 'anular-izq'), k('d', 'corazón-izq'), k('f', 'índice-izq'),
    k('g', 'índice-izq'), k('h', 'índice-der'), k('j', 'índice-der'), k('k', 'corazón-der'), k('l', 'anular-der'),
    k('ñ', 'meñique-der'), k('´', 'meñique-der'), k('ç', 'meñique-der'),
  ],
  [
    k('Mayús izquierda', 'meñique-izq', '⇧ Mayús', 1.25), k('<', 'meñique-izq'), k('z', 'meñique-izq'), k('x', 'anular-izq'),
    k('c', 'corazón-izq'), k('v', 'índice-izq'), k('b', 'índice-izq'), k('n', 'índice-der'), k('m', 'índice-der'),
    k(',', 'corazón-der'), k('.', 'anular-der'), k('-', 'meñique-der'), k('Mayús derecha', 'meñique-der', '⇧ Mayús', 2.75),
  ],
  [k('Espacio', 'pulgar', 'Espacio', 7), k('AltGr', 'pulgar', 'AltGr', 1.5)],
];

const BY_KEY = new Map(ROWS.flat().map((c) => [c.key, c]));

// Carácter → tecla base, con Mayús o con AltGr.
const SHIFTED: Record<string, string> = {
  ª: 'º', '!': '1', '"': '2', '·': '3', $: '4', '%': '5', '&': '6', '/': '7', '(': '8', ')': '9', '=': '0',
  '?': "'", '¿': '¡', '^': '`', '*': '+', '¨': '´', '>': '<', ';': ',', ':': '.', _: '-',
};
const ALTGR: Record<string, string> = { '\\': 'º', '|': '1', '@': '2', '#': '3', '~': '4', '€': '5', '¬': '6', '[': '`', ']': '+', '{': '´', '}': 'ç' };
// Vocales compuestas con tecla muerta: [tecla muerta, necesita Mayús para la tecla muerta].
const DEAD: [RegExp, string, boolean][] = [
  [/[áéíóú]/i, '´', false], [/[àèìòù]/i, '`', false], [/[äëïöü]/i, '´', true], [/[âêîôû]/i, '`', true],
];

const isLeft = (f: Finger) => f.endsWith('-izq');
const shiftFor = (base: string) => (isLeft(BY_KEY.get(base)!.finger) ? 'Mayús derecha' : 'Mayús izquierda');

function result(keys: string[]): { keys: string[]; finger: Finger; fingerName: string } {
  const finger = BY_KEY.get(keys[keys.length - 1])!.finger;
  return { keys, finger, fingerName: FINGER_NAMES[finger] };
}

/** Teclas que hay que pulsar para escribir un carácter y el dedo de la última. */
export function keyFor(char: string): { keys: string[]; finger: Finger; fingerName: string } {
  if (char === ' ') return result(['Espacio']);
  if (char === '\n') return result(['Intro']);
  if (BY_KEY.has(char) && char.length === 1) return result([char]);
  if (SHIFTED[char]) return result([shiftFor(SHIFTED[char]), SHIFTED[char]]);
  if (ALTGR[char]) return result(['AltGr', ALTGR[char]]);
  for (const [re, dead, deadShift] of DEAD) {
    if (re.test(char)) {
      const base = char.normalize('NFD')[0].toLowerCase();
      const upper = char !== char.toLowerCase();
      const deadKeys = deadShift ? [shiftFor(dead), dead] : [dead];
      return result([...deadKeys, ...(upper ? [shiftFor(base)] : []), base]);
    }
  }
  const lower = char.toLowerCase();
  if (lower !== char && BY_KEY.has(lower)) return result([shiftFor(lower), lower]);
  return result(['Espacio']);
}
