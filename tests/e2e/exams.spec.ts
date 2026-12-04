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

async function typeText(page: Page, text: string) {
  await page.getByRole('application', { name: 'Zona de escritura' }).focus();
  for (const c of text) {
    await page.waitForTimeout(50);
    await page.keyboard.press(c);
  }
}

/** Fecha y hora de Madrid dentro de `minutes` minutos. */
function madrid(minutes: number): { date: string; time: string } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(Date.now() + minutes * 60_000)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

test('la profesora configura la nota y pone un examen; el alumno lo hace; el administrador ve el cambio', async ({ page }) => {
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  const yearId = await ensureYear();
  const suffix = Date.now() % 100000;
  const tUser = `eprof${suffix}`;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Elena Ruiz', username: tUser, password: 'clave-segura' });
  const teacher = await signIn(tUser, 'clave-segura');
  const { data: g, error } = await teacher.from('groups')
    .insert({ school_year_id: yearId, level: 'medio', name: 'Exámenes e2e', teacher_id: t.body.userId }).select('id').single();
  if (error) throw error;
  const sUser = `ealum${suffix}`;
  const s = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Iván Soto', username: sUser, groupId: g.id });
  const sPw: string = s.body.password;

  // 1. La profesora cambia la PPM del 5 en la 1ª evaluación
  await login(page, tUser, 'clave-segura');
  await page.getByRole('link', { name: 'Configuración de la nota' }).click();
  const ppm5 = page.getByLabel('Pulsaciones/min de la nota 5');
  const value = Number(await ppm5.inputValue());
  await ppm5.fill(String(value + 1));
  await page.getByRole('button', { name: 'Guardar configuración' }).click();
  await expect(page.getByText('Configuración guardada')).toBeVisible();

  // 2. Crea un examen de la lección 1, ejercicio 1, abierto desde hace 1 minuto, con 2 minutos
  await page.getByRole('button', { name: '+ Nuevo examen' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Título').fill('Examen e2e');
  await dlg.getByLabel('Tiempo máximo (minutos)').fill('2');
  const from = madrid(-1);
  const to = madrid(30);
  await dlg.getByLabel('Día').fill(from.date);
  await dlg.getByLabel('Desde').fill(from.time);
  await dlg.getByLabel('Hasta').fill(to.date === from.date ? to.time : '23:59');
  await dlg.getByRole('button', { name: 'Crear examen' }).click();
  await expect(page.getByRole('link', { name: 'Examen e2e' })).toBeVisible();
  await page.getByRole('button', { name: 'Salir' }).click();

  // 3. El alumno hace el examen y lo entrega; la nota está oculta
  await login(page, sUser, sPw);
  await page.getByRole('link', { name: 'Empezar examen' }).click();
  await expect(page.getByText('Tienes un solo intento.')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByText(/Te quedan 1:5\d|Te quedan 2:00/)).toBeVisible();
  await typeText(page, 'asdf');
  await page.getByRole('button', { name: 'Entregar' }).click();
  await page.getByRole('button', { name: 'Sí, entregar' }).click();
  await expect(page.getByRole('heading', { name: 'Examen entregado' })).toBeVisible();
  await expect(page.getByText('Tu profesor/a te dirá la nota.')).toBeVisible();
  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  await page.getByRole('button', { name: 'Salir' }).click();

  // 4. La profesora ve el examen entregado, lo abre, pone nota a mano y la muestra
  await login(page, tUser, 'clave-segura');
  await page.getByRole('link', { name: 'Configuración de la nota' }).click();
  await page.getByRole('link', { name: 'Examen e2e' }).click();
  const row = page.getByRole('row', { name: /Iván Soto/ });
  await expect(row.getByText('Entregado')).toBeVisible();
  await row.getByRole('button', { name: 'Ver examen' }).click();
  await expect(page.getByRole('dialog').getByText('Lo que escribió')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  await row.getByRole('button', { name: 'Poner nota' }).click();
  await page.getByRole('dialog').getByLabel('Nota').fill('8');
  await page.getByRole('dialog').getByLabel('Motivo').fill('Revisado en clase');
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar nota' }).click();
  await expect(row.getByText('8 (a mano)')).toBeVisible();
  await page.getByRole('button', { name: 'Mostrar la nota a los alumnos' }).click();
  await expect(page.getByText('Los alumnos ven su nota')).toBeVisible();
  await page.getByRole('button', { name: 'Salir' }).click();

  // 5. El alumno ve la nota en su inicio
  await login(page, sUser, sPw);
  const done = page.getByRole('list', { name: 'Hechos' });
  await expect(done.getByText('Examen e2e')).toBeVisible();
  await expect(done.getByText('8', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Salir' }).click();

  // 6. El administrador ve que la profesora cambió la nota de su grupo
  await login(page, a.username, a.password);
  await page.getByRole('link', { name: 'Valores de la nota' }).click();
  await page.getByRole('tab', { name: 'Grado Medio' }).click();
  await expect(page.getByRole('row', { name: /Exámenes e2e/ })).toContainText('Cambiado por el profesor');
});
