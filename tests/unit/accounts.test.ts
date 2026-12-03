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
