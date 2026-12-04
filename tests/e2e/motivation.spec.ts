import { expect, test, type Page } from '@playwright/test';
import { LESSONS } from '../../src/practice/lessons';
import emptyLocalDb from '../integration/global-setup';
import { callFn, ensureYear, seedAdmin, signIn } from '../integration/helpers';

test.afterAll(() => emptyLocalDb());

async function login(page: Page, username: string, password: string) {
  await page.goto('/entrar');
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Clave').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

async function typeText(page: Page, text: string) {
  await page.getByRole('application', { name: 'Zona de escritura' }).focus();
  for (const c of text) {
    await page.waitForTimeout(50);
    if (/^[\x20-\x7e]$/.test(c)) await page.keyboard.press(c);
    else await page.evaluate((key) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })), c);
  }
}

test('objetivos, celebración, inicio del piloto, avatar y ficha del profesor', async ({ page }) => {
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  const yearId = await ensureYear();
  const suffix = Date.now() % 100000;
  const tUser = `rprof${suffix}`;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Rosa Prado', username: tUser, password: 'clave-segura' });
  const teacher = await signIn(tUser, 'clave-segura');
  const { data: g, error } = await teacher.from('groups')
    .insert({ school_year_id: yearId, level: 'medio', name: 'Motivación e2e', teacher_id: t.body.userId }).select('id').single();
  if (error) throw error;
  const sUser = `lalum${suffix}`;
  const s = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Lucía García López', username: sUser, groupId: g.id });
  const sPw: string = s.body.password;

  // 1. La profesora muestra los coches y pone un objetivo con una pieza de avatar de premio
  await login(page, tUser, 'clave-segura');
  await page.getByRole('link', { name: 'Ajustes del grupo' }).click();
  await expect(page.getByLabel('Ranking de mejora semanal (recomendado)')).toBeChecked();
  await page.getByLabel('Mostrar los coches de los compañeros en la carrera').check();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Ajustes guardados.')).toBeVisible();
  await page.getByRole('link', { name: '← Motivación e2e' }).click();
  await page.getByRole('link', { name: 'Objetivos y premios' }).click();
  await page.getByRole('button', { name: '+ Nuevo objetivo' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Título').fill('Tu primer ejercicio');
  await dlg.getByLabel('Tipo').selectOption('ppm');
  await dlg.getByLabel('Meta (PPM)').fill('1');
  await dlg.getByLabel('Premio').selectOption('piece');
  await dlg.getByLabel(/^Pieza(?! de)/).selectOption({ label: 'Estela de fuego' });
  await dlg.getByRole('button', { name: 'Guardar' }).click();
  const goal = page.getByRole('article', { name: 'Tu primer ejercicio' });
  await expect(goal).toContainText('Lo han conseguido: 0 / 1');
  await expect(goal).toContainText('Premio: Estela de fuego para tu avatar');
  await page.getByRole('button', { name: 'Salir' }).click();

  // 2. La alumna practica y lo celebra
  await login(page, sUser, sPw);
  await expect(page.getByText('PILOTO · NIVEL 1')).toBeVisible();
  await expect(page.getByText('Haz tu primera práctica para salir a la pista.')).toBeVisible();
  await page.getByRole('link', { name: 'Seguir practicando · Lección 1' }).click();
  await typeText(page, LESSONS[0].exercises[0].text);
  const party = page.getByRole('dialog', { name: '¡Enhorabuena!' });
  await expect(party).toContainText('¡Trofeo nuevo: Primera práctica!');
  await expect(party).toContainText('¡Objetivo cumplido: Tu primer ejercicio!');
  await party.getByRole('button', { name: 'Seguir' }).click();
  await page.getByRole('link', { name: 'Volver al inicio' }).click();

  // 3. En su inicio: racha, coche en la pista, objetivo conseguido y trofeos
  await expect(page.getByText('1 día')).toBeVisible();
  await expect(page.getByRole('img', { name: /^Tú: / })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Vas por el / })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Objetivos de tu profesor/a' })).toContainText('¡Conseguido!');
  await expect(page.getByRole('region', { name: 'Trofeos' })).toContainText(/\d+ de 33 conseguidos/);

  // 4. Estrena la estela de fuego
  await page.getByRole('link', { name: 'Personalizar avatar' }).click();
  await page.getByRole('button', { name: 'Estela de fuego', exact: true }).click();
  await page.getByRole('button', { name: 'Guardar avatar' }).click();
  await expect(page.getByText('Avatar guardado.')).toBeVisible();
  await page.getByRole('button', { name: 'Salir' }).click();

  // 5. La profesora lo ve en la ficha
  await login(page, tUser, 'clave-segura');
  const row = page.getByRole('row', { name: /Lucía García López/ });
  await row.getByRole('button', { name: 'Lucía García López' }).click();
  const aside = page.getByRole('complementary', { name: 'Ficha de Lucía García López' });
  await expect(aside).toContainText('Piloto nivel 1');
  await aside.getByRole('link', { name: /Ver examen corregido e historial completo/ }).click();
  const mot = page.getByRole('region', { name: 'Motivación' });
  await expect(mot).toContainText('Objetivos cumplidos: Tu primer ejercicio');
  await expect(mot.getByRole('img', { name: /estela de fuego/ })).toBeVisible();
});
