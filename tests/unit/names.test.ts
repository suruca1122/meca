import { nameWarning } from '../../src/lib/names';

test('solo el nombre, o nombre e inicial: sin aviso', () => {
  expect(nameWarning('Lucía', [])).toBeNull();
  expect(nameWarning('Lucía G.', [])).toBeNull();
  expect(nameWarning('  lucía  g ', [])).toBeNull();
  expect(nameWarning('', [])).toBeNull();
});

test('nombre y apellidos: aviso de protección de datos', () => {
  expect(nameWarning('Lucía García López', [])).toMatch(/^Parece que has escrito apellidos/);
  expect(nameWarning('María José', [])).toMatch(/nombre compuesto/);
});

test('mismo nombre que otro alumno del grupo: pide la inicial', () => {
  expect(nameWarning('lucia', ['Lucía', 'Pablo'])).toBe('Ya hay alguien llamado «Lucía» en el grupo. Añade la inicial del apellido a los dos, por ejemplo «Lucía G.».');
  expect(nameWarning('Lucía G.', ['Lucía', 'Pablo'])).toBeNull();
  expect(nameWarning('Lucía G.', ['Lucía G.'])).toMatch(/^Ya hay alguien llamado «Lucía G\.»/);
});
