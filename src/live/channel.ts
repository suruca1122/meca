import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

/** Canal en vivo de un grupo. Las reglas de `realtime.messages` comprueban el grupo a partir de este nombre. */
export const liveTopic = (groupId: string) => `live:${groupId}`;

/** Canal privado: solo entra quien las reglas dejan (profesor del grupo, sus alumnos o el administrador). */
export function openLiveChannel(db: SupabaseClient, groupId: string, userId: string): RealtimeChannel {
  return db.channel(liveTopic(groupId), { config: { private: true, broadcast: { self: false }, presence: { key: userId, enabled: true } } });
}
