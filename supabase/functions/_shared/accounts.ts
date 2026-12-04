// Utilidades de cuentas compartidas por la web (Vite) y las funciones del servidor (Deno).
// No debe importar nada.

export type Role = 'admin' | 'teacher' | 'student';

export const USERNAME_RULE_TEXT =
  'Entre 3 y 30 caracteres: letras sin tilde, números, punto, guion o guion bajo.';

const EMAIL_DOMAIN = 'usuarios.mecarey.invalid';
const PASSWORD_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function normalizeUsername(raw: string): string {
  return stripAccents(raw.trim().toLowerCase());
}

export function isValidUsername(u: string): boolean {
  return /^[a-z0-9._-]{3,30}$/.test(u);
}

// Partículas de los nombres y apellidos que no cuentan para el usuario ("María del Carmen", "de la Cruz").
const PARTICLES = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'i', 'da', 'van', 'von']);
// Nombres que casi siempre son la segunda parte de un nombre compuesto ("María José", "Juan Manuel").
const SECOND_NAMES = new Set([
  'jose', 'maria', 'luis', 'manuel', 'antonio', 'carmen', 'angel', 'ignacio', 'javier', 'jesus', 'belen',
  'isabel', 'pilar', 'teresa', 'elena', 'angeles', 'dolores', 'victoria', 'eugenia', 'mar', 'rocio',
  'francisco', 'miguel', 'carlos', 'pablo', 'alberto', 'andres', 'david', 'daniel', 'lucia', 'cristina',
]);

/**
 * Inicial de cada nombre + primer apellido: "Lucía García Pérez" → lgarcia, "María José García" → mjgarcia.
 * Con cuatro palabras o más, las dos últimas se toman como apellidos. Siempre cumple la regla del usuario.
 */
export function suggestUsername(fullName: string, taken: Set<string>): string {
  const all = normalizeUsername(fullName)
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ''))
    .filter(Boolean);
  const words = all.filter((w) => !PARTICLES.has(w));
  if (words.length === 0) return '';
  let base: string;
  if (words.length === 1) {
    base = words[0];
  } else if (words.length === 2 && words[1].length === 1) {
    // Nombre e inicial del apellido («Lucía G.»): luciag.
    base = words[0] + words[1];
  } else {
    const names = words.length >= 4 ? words.length - 2 : words.length === 3 && SECOND_NAMES.has(words[1]) ? 2 : 1;
    const surname = words[Math.min(names, words.length - 1)];
    base = words.slice(0, names).map((w) => w[0]).join('') + (names < words.length ? surname : '');
  }
  base = base.slice(0, 28);
  if (base.length < 3) base = base.padEnd(3, '1');
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const suffix = String(n);
    const candidate = base.slice(0, 30 - suffix.length) + suffix;
    if (!taken.has(candidate)) return candidate;
  }
}

export function usernameToEmail(u: string): string {
  return `${u}@${EMAIL_DOMAIN}`;
}

export function generatePassword(length = 8): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]).join('');
}
