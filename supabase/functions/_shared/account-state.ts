// Cambios de estado de una cuenta que tocan Auth y la tabla de perfiles a la vez.
// Si el segundo paso falla, se deshace el primero para no dejar la cuenta a medias.
import type { Db } from './db.ts';

/** Da de baja (bloquea la entrada) o reactiva una cuenta. Devuelve si se ha hecho. */
export async function changeActive(db: Pick<Db, 'updateAuthUser' | 'update'>, userId: string, active: boolean): Promise<boolean> {
  const ban = (on: boolean) => db.updateAuthUser(userId, { ban_duration: on ? '876000h' : 'none' });
  if ((await ban(!active)).error) return false;
  const { error } = await db.update('profiles', `id=eq.${userId}`, { active });
  if (!error) return true;
  const undo = await ban(active);
  if (undo.error) console.error(`No se ha podido deshacer el bloqueo de ${userId}:`, undo.error.message);
  return false;
}

/** Borra una cuenta recién creada cuyo alta ha fallado. Devuelve si se ha borrado del todo. */
export async function undoCreate(db: Pick<Db, 'remove' | 'deleteAuthUser'>, userId: string, opts: { profile: boolean }): Promise<boolean> {
  let clean = true;
  if (opts.profile) {
    const { error } = await db.remove('profiles', `id=eq.${userId}`);
    if (error) {
      console.error(`No se ha podido borrar el perfil a medias de ${userId}:`, error.message);
      clean = false;
    }
  }
  const { error } = await db.deleteAuthUser(userId);
  if (error) {
    console.error(`No se ha podido borrar la cuenta a medias ${userId}:`, error.message);
    clean = false;
  }
  return clean;
}
