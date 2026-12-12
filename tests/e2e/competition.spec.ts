import { expect, test, type Browser, type Page } from '@playwright/test';
import emptyLocalDb from '../integration/global-setup';
import { adminClient, callFn, ensureYear, seedAdmin, signIn } from '../integration/helpers';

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
    await page.waitForTimeout(80);
    await page.keyboard.press(c);
  }
}

async function newPage(browser: Browser): Promise<Page> {
  return (await browser.newContext()).newPage();
}

test('competición: inscripción, salida con cuenta atrás, carrera en pantalla, podio y clasificación final', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  const yearId = await ensureYear();
  const suffix = Date.now() % 100000;

  // Dos grupos de profesorado distinto, con un estudiante en cada uno
  const students: { user: string; pw: string; name: string }[] = [];
  for (const [i, gname, sname] of [[1, 'Comp A e2e', 'Ana Gil'], [2, 'Comp B e2e', 'Luis Mar']] as const) {
    const tUser = `cprof${i}${suffix}`;
    const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: `Docente ${i}`, username: tUser, password: 'clave-segura' });
    const teacher = await signIn(tUser, 'clave-segura');
    const { data: g, error } = await teacher.from('groups')
      .insert({ school_year_id: yearId, level: 'medio', name: gname, teacher_id: t.body.userId }).select('id').single();
    if (error) throw error;
    const sUser = `calum${i}${suffix}`;
    const s = await callFn(teacher, 'create-user', { role: 'student', fullName: sname, username: sUser, groupId: g.id });
    students.push({ user: sUser, pw: s.body.password, name: sname });
  }

  // 1. Administración crea la competición, los grupos con su centro, los inscritos y la ronda
  await login(page, a.username, a.password);
  await page.getByRole('link', { name: 'Competiciones' }).click();
  await page.getByRole('button', { name: '+ Nueva competición' }).click();
  await page.getByRole('dialog').getByLabel('Nombre').fill('Liga de prueba');
  await page.getByRole('dialog').getByRole('button', { name: 'Crear' }).click();
  await expect(page.getByRole('heading', { name: 'Liga de prueba' })).toBeVisible();

  const groups = page.getByRole('region', { name: 'Grupos y centros' });
  for (const [gname, centre] of [['Comp A e2e', 'Centro A'], ['Comp B e2e', 'Centro B']]) {
    await groups.getByLabel('Añadir grupo').selectOption({ label: `${gname} · Docente ${gname.includes('A') ? 1 : 2}` });
    await groups.getByRole('button', { name: '+ Añadir grupo' }).click();
    await groups.getByRole('listitem').filter({ hasText: gname }).getByLabel('Centro').fill(centre);
  }
  await groups.getByRole('button', { name: 'Guardar grupos' }).click();
  await expect(groups.getByRole('button', { name: 'Guardar grupos' })).toBeDisabled();

  const members = page.getByRole('region', { name: /Inscritos/ });
  for (const s of students) await members.getByLabel(s.name).check();
  await members.getByRole('button', { name: 'Guardar inscritos' }).click();
  await expect(members.getByRole('button', { name: 'Guardar inscritos' })).toBeDisabled();

  await page.getByRole('button', { name: '+ Añadir ronda' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Nombre').fill('Ronda 1');
  await dlg.getByLabel('Duración').selectOption({ label: '1 minuto' });
  await dlg.getByRole('button', { name: 'Todos los inscritos' }).click();
  await expect(dlg.getByText('2 participantes')).toBeVisible();
  await dlg.getByRole('button', { name: 'Guardar' }).click();
  const round1 = page.getByRole('region', { name: 'Ronda 1' });
  await expect(round1.getByRole('button', { name: 'Dar la salida' })).toBeVisible();

  const code = (await page.getByLabel('Código de la pantalla').textContent())!.trim();

  // 2. La pantalla pública espera la salida
  const screen = await newPage(browser);
  await screen.goto(`/pantalla/${code}`);
  await expect(screen.getByText('Esperando la salida')).toBeVisible();
  await expect(screen.getByText('Ronda 1', { exact: false }).first()).toBeVisible();

  // 3. Cada estudiante entra desde el aviso de su inicio
  const sp: Page[] = [];
  for (const s of students) {
    const p = await newPage(browser);
    await login(p, s.user, s.pw);
    const card = p.getByRole('region', { name: 'Competición' });
    await expect(card.getByText('Competición: Liga de prueba · Ronda 1')).toBeVisible();
    await card.getByRole('link', { name: 'Entrar' }).click();
    await expect(p.getByText('Esperando la salida…')).toBeVisible();
    sp.push(p);
  }

  // 4. Salida: cuenta atrás en todas las pantallas
  await round1.getByRole('button', { name: 'Dar la salida' }).click();
  await expect(screen.getByRole('timer', { name: 'Cuenta atrás' })).toBeVisible({ timeout: 10_000 });
  for (const p of sp) await expect(p.getByRole('timer', { name: 'Cuenta atrás' })).toBeVisible({ timeout: 10_000 });

  // 5. Escriben
  for (const p of sp) await expect(p.getByRole('application', { name: 'Zona de escritura' })).toBeVisible({ timeout: 20_000 });
  await Promise.all(sp.map((p) => typeText(p, 'asdf ')));
  await sp[0].waitForTimeout(2500); // un guardado más

  const lanes = screen.getByRole('listitem', { name: /PPM netas$/ });
  await expect(lanes).toHaveCount(2, { timeout: 10_000 });
  await expect(screen.getByRole('listitem', { name: /Puesto \d: .*Centro A, [1-9]\d* PPM netas/ })).toBeVisible({ timeout: 10_000 });
  await expect(screen.getByRole('listitem', { name: /Puesto \d: .*Centro B, [1-9]\d* PPM netas/ })).toBeVisible({ timeout: 10_000 });

  // 6. Adelantamos el final de la ronda para no esperar el minuto
  const db = adminClient();
  const past = new Date(Date.now() - 1000).toISOString();
  const { error: e1 } = await db.from('competition_rounds').update({ ends_at: past }).eq('name', 'Ronda 1').not('starts_at', 'is', null);
  if (e1) throw e1;

  await expect(screen.getByRole('list', { name: 'Podio' })).toBeVisible({ timeout: 15_000 });
  for (const p of sp) await expect(p.getByRole('heading', { name: 'Tu resultado' })).toBeVisible({ timeout: 15_000 });

  // 7. Administración repite la ronda y termina la competición
  await page.reload();
  await page.getByRole('region', { name: 'Ronda 1' }).getByRole('button', { name: 'Repetir ronda' }).click();
  await expect(page.getByRole('region', { name: 'Ronda 2' })).toContainText('2 participantes');
  await page.getByRole('button', { name: 'Terminar competición' }).click();
  await page.getByRole('button', { name: 'Sí, terminar' }).click();
  await expect(page.getByRole('button', { name: 'Terminar competición' })).toHaveCount(0);
  await expect(screen.getByText('Clasificación final')).toBeVisible({ timeout: 15_000 });
});
