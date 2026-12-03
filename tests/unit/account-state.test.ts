import { expect, test, vi } from 'vitest';
import { changeActive, undoCreate } from '@shared/account-state';

const ok = { data: null, error: null };
const fail = { data: null, error: { message: 'caído' } };

test('dar de baja bloquea la entrada y marca el perfil', async () => {
  const db = { updateAuthUser: vi.fn(async () => ok), update: vi.fn(async () => ok) };
  expect(await changeActive(db, 'u1', false)).toBe(true);
  expect(db.updateAuthUser).toHaveBeenCalledWith('u1', { ban_duration: '876000h' });
  expect(db.update).toHaveBeenCalledWith('profiles', 'id=eq.u1', { active: false });
});

test('si no se puede marcar el perfil, se deshace el bloqueo y se informa del fallo', async () => {
  const db = { updateAuthUser: vi.fn(async () => ok), update: vi.fn(async () => fail) };
  expect(await changeActive(db, 'u1', false)).toBe(false);
  expect(db.updateAuthUser).toHaveBeenLastCalledWith('u1', { ban_duration: 'none' });
});

test('si no se puede bloquear la entrada, no se toca el perfil', async () => {
  const db = { updateAuthUser: vi.fn(async () => fail), update: vi.fn(async () => ok) };
  expect(await changeActive(db, 'u1', true)).toBe(false);
  expect(db.update).not.toHaveBeenCalled();
});

test('deshacer un alta que falla a medias queda anotado en el registro del servidor', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const db = { remove: vi.fn(async () => ok), deleteAuthUser: vi.fn(async () => fail) };
  expect(await undoCreate(db, 'u1', { profile: true })).toBe(false);
  expect(db.remove).toHaveBeenCalledWith('profiles', 'id=eq.u1');
  expect(log).toHaveBeenCalledWith(expect.stringContaining('u1'), 'caído');
  log.mockRestore();
});
