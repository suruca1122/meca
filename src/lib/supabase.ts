import { createClient } from '@supabase/supabase-js';

// Solo la clave pública llega al navegador. La clave maestra nunca se usa en la web.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL ?? 'http://127.0.0.1:54321',
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'missing-anon-key',
);
