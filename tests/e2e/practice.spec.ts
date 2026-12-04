import { expect, test, type Page } from '@playwright/test';
import { LESSONS } from '../../src/practice/lessons';
import emptyLocalDb from '../integration/global-setup';
import { callFn, ensureYear, seedAdmin, signIn } from '../integration/helpers';

// La prueba básica empieza sin curso escolar: deja la base de datos local vacía al terminar.
test.afterAll(() => emptyLocalDb());

async function login(page: Page, username: string, password: string) {
  await page.goto('/entrar');
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Clave').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

async function typeText(page: Page, text: string) {
  await page.getByRole('application', { name: 'Zona de escritura' }).focus();
  // keyboard.type no emite keydown para teclas que no están en el teclado de EE. UU. (ñ, ç…);
  // un teclado español real sí, así que se pulsa tecla a tecla.
  // Ritmo humano: la base de datos rechaza más de 1500 PPM.
  for (const c of text) {
    await page.waitForTimeout(50);
    if (c === '\n') await page.keyboard.press('Enter');
    else if (/^[\x20-\x7e]$/.test(c)) await page.keyboard.press(c);
    else await page.evaluate((key) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })), c);
  }
}

test('el profesor crea un texto, el alumno practica y el profesor abre lecciones y bloques al grupo', async ({ page }) => {
  // Preparación: curso, profesora, grupo y alumno
  const a = await seedAdmin();
  const admin = await signIn(a.username, a.password);
  const yearId = await ensureYear();
  const suffix = Date.now() % 100000;
  const tUser = `mprof${suffix}`;
  const t = await callFn(admin, 'create-user', { role: 'teacher', fullName: 'Marta Pérez', username: tUser, password: 'clave-segura' });
  const teacher = await signIn(tUser, 'clave-segura');
  const { data: g, error } = await teacher.from('groups')
    .insert({ school_year_id: yearId, level: 'medio', name: 'Práctica e2e', teacher_id: t.body.userId }).select('id').single();
  if (error) throw error;
  const sUser = `jalum${suffix}`;
  const s = await callFn(teacher, 'create-user', { role: 'student', fullName: 'Jorge Alonso', username: sUser, groupId: g.id });
  const sPw: string = s.body.password;

  // 1. La profesora crea un texto de práctica
  await login(page, tUser, 'clave-segura');
  await page.getByRole('link', { name: 'Textos propios' }).click();
  await page.getByRole('button', { name: '+ Nuevo texto' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Título').fill('Correo de prueba');
  await dlg.getByLabel('Texto').fill('Buenos días, le escribo por la factura.');
  await dlg.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('cell', { name: 'Correo de prueba' })).toBeVisible();
  await page.getByRole('button', { name: 'Salir' }).click();

  // 2. El alumno entra y sigue por la lección 1
  await login(page, sUser, sPw);
  await page.getByRole('link', { name: 'Seguir practicando · Lección 1' }).click();

  // 3. Escribe el primer ejercicio sin fallos
  await typeText(page, LESSONS[0].exercises[0].text);
  // Primera práctica: celebración con trofeos
  await expect(page.getByRole('dialog', { name: '¡Enhorabuena!' })).toContainText('¡Trofeo nuevo: Primera práctica!');
  await page.getByRole('button', { name: 'Seguir' }).click();
  await expect(page.getByText('PPM', { exact: true })).toBeVisible();
  await expect(page.getByText('100 %').first()).toBeVisible();

  // 4. Vuelve al inicio y ve la práctica
  await page.getByRole('link', { name: 'Volver al inicio' }).click();
  const recent = page.getByRole('region', { name: 'Tus últimas prácticas' });
  await expect(recent.getByText(`Lección 1 · ${LESSONS[0].exercises[0].title}`)).toBeVisible();

  // 5. Abre el texto de su profesora
  await page.getByRole('link', { name: 'Correo de prueba' }).click();
  await expect(page.getByRole('heading', { name: 'Correo de prueba' })).toBeVisible();
  await page.goto('/alumno');
  await page.getByRole('button', { name: 'Salir' }).click();

  // 6. La profesora ve la lección del alumno y le abre hasta la 4
  await login(page, tUser, 'clave-segura');
  const row = page.getByRole('row', { name: /Jorge Alonso/ });
  await expect(row.getByRole('cell', { name: '1 / 20', exact: true })).toBeVisible();
  await row.getByRole('button', { name: 'Abrir lecciones' }).click();
  await page.getByRole('dialog').getByLabel('Abrir hasta la lección').selectOption('4');
  await page.getByRole('dialog').getByRole('button', { name: 'Abrir' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Salir' }).click();

  // 7. El alumno ve la lección 4 abierta
  await login(page, sUser, sPw);
  const l4 = page.locator('.lesson-card').nth(3);
  await expect(l4).toContainText('Abierta');
  await expect(page.locator('.lesson-card').nth(5)).not.toContainText('Abierta');
  await page.getByRole('button', { name: 'Salir' }).click();

  // 8. La profesora abre hasta el bloque 6 a todo el grupo
  await login(page, tUser, 'clave-segura');
  await page.getByRole('button', { name: 'Abrir bloques al grupo' }).click();
  const blocks = page.getByRole('dialog');
  await expect(blocks).toContainText('Ahora el grupo tiene abierto hasta: 1 · Fila guía');
  await blocks.getByLabel('Abrir hasta el bloque').selectOption('6');
  await blocks.getByRole('button', { name: 'Abrir' }).click();
  await expect(blocks).toHaveCount(0);
  await page.getByRole('button', { name: 'Salir' }).click();

  // 9. El alumno tiene abierto el bloque 6 sin haber superado los anteriores; el 7 sigue cerrado
  await login(page, sUser, sPw);
  await expect(page.locator('.lesson-card').nth(5)).toContainText('Abierta');
  await expect(page.locator('.lesson-card').nth(6)).not.toContainText('Abierta');
});
