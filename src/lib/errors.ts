const KNOWN: [RegExp, string][] = [
  [/invalid login credentials/i, 'Usuario o clave incorrectos'],
  [/banned/i, 'Esta cuenta está dada de baja. Habla con el administrador.'],
  [/failed to fetch|network|load failed/i, 'No hay conexión con el servidor. Inténtalo de nuevo.'],
];

// Mensajes que ya vienen en español desde nuestras funciones del servidor o la base de datos.
const SPANISH = /[áéíóúñ¿¡]|^(Ese|Este|Esta|La|El|No|Falta|Escribe|Entre|Solo|Tipo)\b/;

export function toSpanishError(e: unknown): string {
  const message = typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e ?? '');
  for (const [re, text] of KNOWN) if (re.test(message)) return text;
  if (SPANISH.test(message)) return message;
  return 'Ha ocurrido un error. Inténtalo de nuevo.';
}
