import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { LESSONS } from '../../src/practice/lessons';
import emptyLocalDb from '../integration/global-setup';
import { callFn, ensureYear, seedAdmin, signIn } from '../integration/helpers';
import { readZip } from '../readZip';

test.afterAll(() => emptyLocalDb());

async function login(page: Page, username: string, password: string) {
  await page.goto('/entrar');
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Clave').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

async function typeText(page: Page, text: string) {
  const area = page.getByRole('application', { name: 'Zona de escritura' });
  await area.focus();
  for (const c of text) {
    await page.waitForTimeout(40);
    if (c === '\n') await page.keyboard.press('Enter');
    else if (/^[\x20-\x7e]$/.test(c)) await page.keyboard.press(c);
    else await area.dispatchEvent('keydown', { key: c }); // ñ, tildes: Playwright no tiene esas teclas
  }
}

/** Fecha de Madrid desplazada `days` días (aaaa-mm-dd). */
function madridDate(days: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(Date.now() + days * 86_400_000));
}

test('panel del grupo, en clase ahora y exportar a Excel', async ({ browser }) => {
  test.setTimeout(120_000);
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  const yearId = await ensureYear();
  const suffix = Date.now() % 100000;
  const tUser = `pprof${suffix}`;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Pilar Gómez', username: tUser, password: 'clave-segura' });
  const teacherDb = await signIn(tUser, 'clave-segura');
  const { data: g, error } = await teacherDb.from('groups')
    .insert({ school_year_id: yearId, level: 'medio', name: 'Panel e2e', teacher_id: t.body.userId }).select('id').single();
  if (error) throw error;
  const sUser = `palum${suffix}`;
  const s = await callFn(teacherDb, 'create-user', { role: 'student', fullName: 'Nerea Vidal', username: sUser, groupId: g.id });

  const tCtx = await browser.newContext({ acceptDownloads: true });
  const sCtx = await browser.newContext();
  const prof = await tCtx.newPage();
  const alum = await sCtx.newPage();

  // 1. La profesora pone las fechas de la 1ª evaluación
  await login(prof, tUser, 'clave-segura');
  await prof.getByRole('link', { name: 'Configuración de la nota' }).click();
  await prof.getByLabel('Empieza').fill(madridDate(-30));
  await prof.getByLabel('Termina').fill(madridDate(30));
  await prof.getByRole('button', { name: 'Guardar configuración' }).click();
  await expect(prof.getByText('Configuración guardada')).toBeVisible();

  // 2. El alumno practica un ejercicio; la profesora lo ve en el panel y abre su ficha lateral
  await login(alum, sUser, s.body.password);
  await alum.getByRole('link', { name: 'Seguir practicando · Lección 1' }).click();
  await typeText(alum, LESSONS[0].exercises[0].text);
  await alum.getByRole('dialog', { name: '¡Enhorabuena!' }).getByRole('button', { name: 'Seguir' }).click();
  await expect(alum.getByRole('heading', { name: 'Resultado' })).toBeVisible();

  await prof.getByRole('link', { name: '← Panel e2e' }).click();
  const row = prof.getByRole('row', { name: /Nerea Vidal/ });
  await expect(row).toContainText('Al día');
  await expect(row).toContainText('Últ. conexión: hoy');
  await expect(row.getByRole('cell').nth(2)).toHaveText(/^\d+$/); // mejor PPM
  await row.getByRole('button', { name: 'Nerea Vidal' }).click();
  await expect(prof.getByRole('complementary', { name: 'Ficha de Nerea Vidal' })).toBeVisible();

  // 3. «En clase ahora»: el alumno empieza otro ejercicio y escribe
  await prof.getByRole('link', { name: 'En clase ahora' }).click();
  await expect(prof.getByRole('heading', { name: 'En clase ahora' })).toBeVisible();
  const card = prof.getByRole('article', { name: 'Nerea Vidal' });
  await alum.getByRole('link', { name: 'Siguiente ejercicio' }).click();
  await typeText(alum, LESSONS[0].exercises[1].text.slice(0, 12));
  await expect(card).toContainText('Escribiendo', { timeout: 20_000 });
  await expect(card).toContainText(`Lección 1 · Ejercicio 2 de ${LESSONS[0].exercises.length}`);
  await expect(card).toContainText('1 ejercicio hoy');
  await expect(prof.getByRole('group', { name: 'Conectados' })).toContainText('1 / 1');

  // 4. Exporta a Excel y el archivo trae al alumno en la hoja «Práctica»
  await prof.getByRole('link', { name: '← Estudiantes y progreso' }).click();
  await prof.getByRole('button', { name: 'Exportar a Excel' }).click();
  const [download] = await Promise.all([
    prof.waitForEvent('download'),
    prof.getByRole('dialog', { name: 'Exportar a Excel' }).getByRole('button', { name: 'Descargar' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^Meca-Rey Medio \d+ - 1a evaluacion\.xlsx$/);
  const files = readZip(new Uint8Array(readFileSync((await download.path())!)));
  expect(files['xl/workbook.xml']).toContain('name="Práctica"');
  expect(files['xl/worksheets/sheet2.xml']).toContain('Nerea Vidal');
  expect(files['xl/worksheets/sheet1.xml']).toContain('Nerea Vidal');

  await tCtx.close();
  await sCtx.close();
});
