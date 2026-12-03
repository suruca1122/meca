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

export function suggestUsername(fullName: string, taken: Set<string>): string {
  const words = normalizeUsername(fullName)
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ''))
    .filter(Boolean);
  if (words.length === 0) return '';
  const base = (words.length === 1 ? words[0] : words[0][0] + words[1]).slice(0, 28);
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}${n}`)) n++;
  return `${base}${n}`;
}

export function usernameToEmail(u: string): string {
  return `${u}@${EMAIL_DOMAIN}`;
}

export function generatePassword(length = 8): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]).join('');
}
