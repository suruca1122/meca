// Caracteres que se escriben con un teclado de distribución española (España) y limpieza de textos pegados.

const LETTERS = 'abcdefghijklmnopqrstuvwxyzñç';
const VOWELS_WITH_MARKS = 'áéíóúàèìòùäëïöüâêîôû';
const SIGNS = 'ºª\\!|"@·#$~%&¬/()=\'?¡¿[]{}^`´¨*+<>,;.:-_€';

export const TYPEABLE: Set<string> = new Set([
  ...LETTERS, ...LETTERS.toUpperCase(),
  ...VOWELS_WITH_MARKS, ...VOWELS_WITH_MARKS.toUpperCase(),
  ...'0123456789', ' ', '\n', ...SIGNS,
]);

/** Deja un texto pegado (de Word, del correo…) listo para escribirse. */
export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[   ]/g, ' ')
    .replace(/[“”«»„]/g, '"')
    .replace(/[‘’‚]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .split('\n')
    .map((line) => line.replace(/ +$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Caracteres distintos que no se pueden escribir con un teclado español, en orden de aparición. */
export function untypableChars(text: string): string[] {
  const out: string[] = [];
  for (const c of text) if (!TYPEABLE.has(c) && !out.includes(c)) out.push(c);
  return out;
}
