// Consultas comunes de las funciones de la competición. El reloj de referencia es el de este servidor.
export type RoundRow = {
  id: string; competition_id: string; position: number; name: string; duration_s: number; body: string;
  allow_backspace: boolean; starts_at: string | null; ends_at: string | null;
};
export type EntryRow = {
  round_id: string; student_id: string; joined_at: string | null; key_log: [string, number][] | null; keystrokes: number;
  errors: number; net_ppm: number; accuracy: number | string; left_window: number[] | null; submitted_at: string | null;
  disqualified_reason: string | null;
};
export const ROUND_COLS = 'id,competition_id,position,name,duration_s,body,allow_backspace,starts_at,ends_at';
export const ENTRY_COLS = 'round_id,student_id,joined_at,key_log,keystrokes,errors,net_ppm,accuracy,left_window,submitted_at,disqualified_reason';
