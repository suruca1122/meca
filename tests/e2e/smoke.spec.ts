import { expect, test, type Page } from '@playwright/test';
import { formatDate } from '../../src/lib/format';
import { seedAdmin } from '../integration/helpers';

async function login(page: Page, username: string, password: string) {
  await page.goto('/entrar');
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Clave').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

async function readPassword(page: Page): Promise<string> {
  const text = await page.locator('.secret').innerText();
  return /Clave:\s*(\S+)/.exec(text)![1];
}

test('admin → profesor → alumno', async ({ page }) => {
  const admin = await seedAdmin();

  // El administrador crea el curso y da de alta a un profesor
  await login(page, admin.username, admin.password);
  await expect(page.getByText('Crea el curso escolar para empezar')).toBeVisible();
  await page.getByRole('button', { name: 'Crear curso' }).click();
  await expect(page.getByText('Todos los grupos · curso 2026-27')).toBeVisible();
  await page.getByRole('button', { name: '+ Dar de alta docente' }).click();
  await page.getByRole('dialog').getByLabel('Nombre y apellidos').fill('Carmen Navarro');
  await expect(page.getByRole('dialog').getByLabel('Usuario')).toHaveValue('cnavarro');
  await page.getByRole('dialog').getByRole('button', { name: 'Dar de alta' }).click();
  const carmenPw = await readPassword(page);
  await page.getByRole('button', { name: 'Hecho' }).click();
  await page.getByRole('button', { name: 'Salir' }).click();

  // La profesora crea un grupo y da de alta a una alumna
  await login(page, 'CNavarro', carmenPw);
  await expect(page.getByText('Todavía no tienes grupos')).toBeVisible();
  await page.getByRole('button', { name: '+ Crear grupo' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Grado Medio' }).click();
  await page.getByLabel('Nombre del grupo').fill('1º GM Gestión Administrativa');
  await page.getByRole('dialog').getByRole('button', { name: 'Crear grupo' }).click();
  await expect(page.getByText('Se ha creado el grupo Medio 1')).toBeVisible();
  const today = formatDate(new Date().toISOString());
  await expect(page.getByText(`Grupo Medio 1 · Grado Medio · Profesor/a: Carmen Navarro · creado el ${today}`)).toBeVisible();
  await page.getByRole('button', { name: '+ Añadir estudiante' }).click();
  await expect(page.getByRole('dialog')).toContainText('Por protección de datos, escribe solo el nombre');
  await page.getByRole('dialog').getByLabel('Nombre', { exact: true }).fill('Lucía G.');
  await page.getByRole('dialog').getByRole('button', { name: 'Dar de alta' }).click();
  const luciaPw = await readPassword(page);
  await page.getByRole('button', { name: 'Hecho' }).click();
  await expect(page.getByRole('cell', { name: 'Lucía G.' })).toBeVisible();
  await page.getByRole('button', { name: 'Salir' }).click();

  // La alumna entra y ve su inicio
  await login(page, 'luciag', luciaPw);
  await expect(page.getByRole('heading', { name: '¡Hola, Lucía!' })).toBeVisible();
  await expect(page.getByText(/Grupo Medio 1 · 1º GM Gestión Administrativa · Profesor\/a: Carmen Navarro/)).toBeVisible();

  // No puede entrar en la zona del administrador
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/alumno$/);

  // El tema elegido se recuerda
  await page.getByRole('button', { name: 'Oscuro' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'oscuro');
  await expect(page.getByRole('button', { name: 'Oscuro' })).toHaveAttribute('aria-pressed', 'true');
});
