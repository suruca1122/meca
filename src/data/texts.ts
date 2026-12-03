import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { normalizeText } from '../practice/chars';

export type CustomText = {
  id: string; ownerId: string; ownerName: string; title: string; body: string;
  forPractice: boolean; forExam: boolean; shared: boolean; updatedAt: string;
};

const SELECT = 'id, owner_id, title, body, for_practice, for_exam, shared, updated_at, owner:profiles!custom_texts_owner_id_fkey(full_name)';

type Row = {
  id: string; owner_id: string; title: string; body: string; for_practice: boolean; for_exam: boolean; shared: boolean;
  updated_at: string; owner: { full_name: string } | null;
};

function toText(r: Row): CustomText {
  return {
    id: r.id, ownerId: r.owner_id, ownerName: r.owner?.full_name ?? '', title: r.title, body: r.body,
    forPractice: r.for_practice, forExam: r.for_exam, shared: r.shared, updatedAt: r.updated_at,
  };
}

/** Textos que la persona con sesión puede ver. */
export async function listTexts(db: SupabaseClient = supabase): Promise<CustomText[]> {
  const { data, error } = await db.from('custom_texts').select(SELECT).order('updated_at', { ascending: false });
  if (error) throw error;
  const texts = (data as unknown as Row[]).map(toText);
  // El alumno no lee el perfil de su profesor: el nombre llega por group_teacher_name.
  const unnamed = [...new Set(texts.filter((t) => !t.ownerName).map((t) => t.ownerId))];
  if (unnamed.length) {
    const { data: groups } = await db.from('groups').select('id, teacher_id').in('teacher_id', unnamed);
    for (const owner of unnamed) {
      const g = (groups ?? []).find((x) => x.teacher_id === owner);
      if (!g) continue;
      const { data: name } = await db.rpc('group_teacher_name', { gid: g.id });
      if (typeof name === 'string') texts.filter((t) => t.ownerId === owner).forEach((t) => (t.ownerName = name));
    }
  }
  return texts;
}

export async function saveText(
  t: { id?: string; title: string; body: string; forPractice: boolean; forExam: boolean; shared: boolean },
  db: SupabaseClient = supabase,
): Promise<CustomText> {
  const row = { title: t.title.trim(), body: normalizeText(t.body), for_practice: t.forPractice, for_exam: t.forExam, shared: t.shared };
  const q = t.id ? db.from('custom_texts').update(row).eq('id', t.id) : db.from('custom_texts').insert(row);
  const { data, error } = await q.select(SELECT).single();
  if (error) throw error;
  return toText(data as unknown as Row);
}

/** Borra un texto propio a petición de su dueño. Las prácticas hechas con él se conservan. */
export async function deleteText(id: string, db: SupabaseClient = supabase): Promise<void> {
  const { error } = await db.from('custom_texts').delete().eq('id', id);
  if (error) throw error;
}
