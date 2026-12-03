import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type SchoolYear = { id: string; name: string };

export async function getActiveYear(db: SupabaseClient = supabase): Promise<SchoolYear | null> {
  const { data, error } = await db.from('school_years').select('id, name').eq('status', 'active').maybeSingle();
  if (error) throw error;
  return data;
}

export async function createYear(name: string, db: SupabaseClient = supabase): Promise<SchoolYear> {
  const { data, error } = await db.from('school_years').insert({ name: name.trim() }).select('id, name').single();
  if (error) throw error;
  return data;
}
