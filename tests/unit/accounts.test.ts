import { normalizeUsername, isValidUsername, suggestUsername, usernameToEmail, generatePassword } from '@shared/accounts';

test('normaliza usuarios', () => {
  expect(normalizeUsername('  LGarcía ')).toBe('lgarcia');
  expect(normalizeUsername('Muñoz')).toBe('munoz');
  expect(isValidUsername('lgarcia')).toBe(true);
  expect(isValidUsername('l garcia')).toBe(false);
  expect(isValidUsername('lg')).toBe(false);
});

test('sugiere inicial + primer apellido y evita repetidos', () => {
  expect(suggestUsername('Lucía García Pérez', new Set())).toBe('lgarcia');
  expect(suggestUsername('Lucía García', new Set(['lgarcia']))).toBe('lgarcia2');
  expect(suggestUsername('Lucía García', new Set(['lgarcia', 'lgarcia2']))).toBe('lgarcia3');
  expect(suggestUsername('Íñigo', new Set())).toBe('inigo');
});

test('correo ficticio y clave', () => {
  expect(usernameToEmail('lgarcia')).toBe('lgarcia@usuarios.mecarey.invalid');
  const p = generatePassword();
  expect(p).toMatch(/^[abcdefghjkmnpqrstuvwxyz23456789]{8}$/);
  expect(generatePassword()).not.toBe(p);
});

test('nombres compuestos: iniciales de todos los nombres + primer apellido', () => {
  expect(suggestUsername('María José García', new Set())).toBe('mjgarcia');
  expect(suggestUsername('María José García López', new Set())).toBe('mjgarcia');
  expect(suggestUsername('Juan Manuel Ortega Ruiz', new Set())).toBe('jmortega');
  expect(suggestUsername('María del Carmen Ruiz Gómez', new Set())).toBe('mcruiz');
  expect(suggestUsername('Juan de la Cruz Pérez', new Set())).toBe('jcruz');
  expect(suggestUsername('Lucía García Pérez', new Set())).toBe('lgarcia');
  expect(suggestUsername('Ana Belén', new Set())).toBe('abelen');
});

test('la sugerencia siempre cumple la regla del usuario', () => {
  expect(isValidUsername(suggestUsername('Li', new Set()))).toBe(true);
  const long = 'Ana ' + 'x'.repeat(40);
  const base = suggestUsername(long, new Set());
  const taken = new Set([base, ...Array.from({ length: 150 }, (_, i) => `${base}${i + 2}`)]);
  expect(isValidUsername(suggestUsername(long, taken))).toBe(true);
});

test('nombre con la inicial del apellido: nombre + inicial', () => {
  expect(suggestUsername('Lucía G.', new Set())).toBe('luciag');
  expect(suggestUsername('Lucía G', new Set(['luciag']))).toBe('luciag2');
  expect(suggestUsername('Lucía', new Set())).toBe('lucia');
});
