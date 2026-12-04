import { crc32, xlsx } from '../../src/lib/xlsx';
import { readZip } from '../readZip';


test('crc32 de "123456789" es 0xCBF43926', () => {
  expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
});

test('el zip se puede leer y trae las hojas', () => {
  const files = readZip(xlsx([{ name: 'Notas', rows: [['Alumno', 'Nota'], ['Ana Ruiz', 6.5]] }, { name: 'Práctica', rows: [['Alumno']] }]));
  expect(Object.keys(files).sort()).toEqual([
    '[Content_Types].xml', '_rels/.rels', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/workbook.xml',
    'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml',
  ]);
  expect(files['xl/worksheets/sheet1.xml']).toContain('Ana Ruiz');
  expect(files['xl/workbook.xml']).toContain('name="Práctica"');
  expect(files['[Content_Types].xml']).toContain('/xl/worksheets/sheet2.xml');
  // La primera fila va en negrita (estilo 1).
  expect(files['xl/worksheets/sheet1.xml']).toMatch(/<c r="A1" s="1" t="inlineStr">/);
  expect(files['xl/worksheets/sheet1.xml']).toMatch(/<c r="A2" t="inlineStr">/);
});

test('escapa & < > y comillas, y conserva ñ y tildes', () => {
  const files = readZip(xlsx([{ name: 'A&B', rows: [['x'], ['Peña & "Núñez" <1º> \'a\'']] }]));
  const sheet = files['xl/worksheets/sheet1.xml'];
  expect(sheet).toContain('Peña &amp; &quot;Núñez&quot; &lt;1º&gt; &apos;a&apos;');
  expect(files['xl/workbook.xml']).toContain('name="A&amp;B"');
});

test('las notas usan coma decimal solo al mostrar: en Excel van como números', () => {
  const sheet = readZip(xlsx([{ name: 'Notas', rows: [['Nota'], [6.75], [null]] }]))['xl/worksheets/sheet1.xml'];
  expect(sheet).toContain('<c r="A2"><v>6.75</v></c>');
  expect(sheet).not.toContain('6,75');
  expect(sheet).not.toContain('r="A3"');
});
