// Consultas comunes de las funciones de examen. El reloj de referencia es el de este servidor.
import type { Db } from './db.ts';

export type ExamRow = {
  id: string; group_id: string; evaluation_id: string; title: string; time_limit_s: number;
  opens_at: string; closes_at: string; allow_backspace: boolean; show_grade: boolean;
};

export type AttemptRow = {
  id: string; exam_id: string; student_id: string; started_at: string; deadline: string;
  submitted_at: string | null; key_log: [string, number][]; left_window: number[] | null;
};

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Gracia tras la hora límite para que llegue la última entrega. */
export const GRACE_MS = 30_000;

export const EXAM_COLS = 'id,group_id,evaluation_id,title,time_limit_s,opens_at,closes_at,allow_backspace,show_grade';
export const ATTEMPT_COLS = 'id,exam_id,student_id,started_at,deadline,submitted_at,key_log,left_window';

export async function examText(db: Db, examId: string): Promise<string> {
  const t = await db.selectOne<{ body: string }>('exam_texts', `select=body&exam_id=eq.${examId}`);
  return t?.body ?? '';
}
