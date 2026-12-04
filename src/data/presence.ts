import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

/** Apunta la última conexión de quien tiene la sesión. Si falla, no pasa nada: se reintenta más tarde. */
export async function touchLastSeen(db: SupabaseClient = supabase): Promise<void> {
  try {
    await db.rpc('touch_last_seen');
  } catch {
    // sin conexión: se apuntará la próxima vez
  }
}
