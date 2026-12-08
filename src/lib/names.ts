/** Protección de datos: los alumnos se dan de alta solo con el nombre (y la inicial del apellido si se repite). */

export const NAME_PRIVACY_TEXT =
  'Por protección de datos, escribe solo el nombre, sin apellidos. '
  + 'Si hay dos estudiantes con el mismo nombre en el grupo, añade la inicial del apellido: «Lucía G.».';

const key = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();

/** Aviso (no bloquea) si el nombre repite el de otro alumno del grupo o parece llevar apellidos. */
export function nameWarning(name: string, existing: string[]): string | null {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const same = existing.find((e) => key(e) === key(name));
  if (same) return `Ya hay alguien llamado «${same.trim()}» en el grupo. Añade la inicial del apellido a los dos, por ejemplo «${same.trim().split(/\s+/)[0]} G.».`;
  if (words.length === 1 || (words.length === 2 && /^\p{L}\.?$/u.test(words[1]))) return null;
  return 'Parece que has escrito apellidos. Por protección de datos, escribe solo el nombre (y la inicial del apellido si hay '
    + 'dos estudiantes con el mismo nombre, por ejemplo «Lucía G.»). Si es un nombre compuesto, puedes seguir.';
}
