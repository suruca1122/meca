import { expect, test, type Page } from '@playwright/test';
import emptyLocalDb from '../integration/global-setup';
import { callFn, ensureYear, seedAdmin, signIn } from '../integration/helpers';

test.afterAll(() => emptyLocalDb());

async function login(page: Page, username: string, password: string) {
  await page.goto('/entrar');
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Clave').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

/** Pulsa una tecla en la zona de juego (la ñ no está en el teclado de EE. UU. de Playwright). */
async function press(page: Page, key: string) {
  if (/^[\x20-\x7e]$/.test(key)) await page.keyboard.press(key);
  else await page.evaluate((k) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })), key);
}

test('el alumno juega a Letra a letra, ve su récord y la profesora ve la partida', async ({ page }) => {
  test.setTimeout(90_000);
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  const yearId = await ensureYear();
  const suffix = Date.now() % 100000;
  const tUser = `gprof${suffix}`;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Elena Mora', username: tUser, password: 'clave-segura' });
  const teacher = await signIn(tUser, 'clave-segura');
  const { data: g, error } = await teacher.from('groups')
    .insert({ school_year_id: yearId, level: 'medio', name: 'Juegos e2e', teacher_id: t.body.userId }).select('id').single();
  if (error) throw error;
  const sUser = `galum${suffix}`;
  const s = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Hugo Ramos', username: sUser, groupId: g.id });

  // 1. El alumno entra en «Juegos»: La oficina está cerrada
  await login(page, sUser, s.body.password);
  await page.getByRole('navigation', { name: 'Estudiante' }).getByRole('link', { name: 'Juegos' }).click();
  await expect(page.getByRole('article', { name: 'La oficina' })).toContainText('Se abre con la lección 8');
  await page.getByRole('link', { name: 'Jugar a Letra a letra' }).click();

  // 2. Juega: acierta letras durante más de 6 s y luego falla tres veces
  await page.getByRole('application', { name: 'Zona de juego' }).focus();
  await page.keyboard.press('a'); // empieza
  const big = page.locator('.letters-big');
  const until = Date.now() + 6500;
  let hits = 0;
  while (Date.now() < until) {
    await press(page, (await big.textContent())!);
    hits++;
    await page.waitForTimeout(150);
  }
  for (let i = 0; i < 3; i++) {
    const cur = (await big.textContent())!;
    await press(page, cur === 'a' ? 's' : 'a');
    await page.waitForTimeout(100);
  }
  await expect(page.getByText(/^\+\d+ XP$/)).toBeVisible();
  await expect(page.getByText(`Tu récord: ${hits}`)).toBeVisible();
  const dlg = page.getByRole('dialog', { name: '¡Enhorabuena!' });
  if (await dlg.isVisible()) await dlg.getByRole('button', { name: 'Seguir' }).click();

  // 3. Vuelve a los juegos y ve su récord
  await page.getByRole('link', { name: 'Volver a los juegos' }).click();
  await expect(page.getByRole('article', { name: 'Letra a letra' })).toContainText(`Tu récord: ${hits}`);
  await page.getByRole('button', { name: 'Salir' }).click();

  // 4. La profesora ve la partida en la ficha del alumno
  await login(page, tUser, 'clave-segura');
  await expect(page.getByRole('link', { name: 'Textos propios' })).toBeVisible();
  await page.goto(`/profesor/alumno/${s.body.userId}`);
  await expect(page.getByRole('region', { name: 'Motivación' })).toContainText('Partidas: 1');
});
