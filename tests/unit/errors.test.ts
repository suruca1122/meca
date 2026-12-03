import { toSpanishError } from '../../src/lib/errors';

test('traduce los errores de entrada y de red', () => {
  expect(toSpanishError({ message: 'Invalid login credentials' })).toBe('Usuario o clave incorrectos');
  expect(toSpanishError({ message: 'User is banned' })).toBe('Esta cuenta está dada de baja. Habla con el administrador.');
  expect(toSpanishError({ message: 'Failed to fetch' })).toBe('No hay conexión con el servidor. Inténtalo de nuevo.');
  expect(toSpanishError({ message: 'cualquier otra cosa' })).toBe('Ha ocurrido un error. Inténtalo de nuevo.');
});

test('deja pasar los mensajes que ya vienen en español de nuestras funciones', () => {
  expect(toSpanishError(new Error('Ese usuario ya existe'))).toBe('Ese usuario ya existe');
});
