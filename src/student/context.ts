import type { SupabaseClient } from '@supabase/supabase-js';
import type { GradeConfig } from '@shared/grade';
import { defaultConfig } from '@shared/grade';
import { listGroups, type Group } from '../data/groups';
import { getUnlock, listMyResults, type PracticeResult } from '../data/practice';
import { listTexts, type CustomText } from '../data/texts';
import { getActiveYear } from '../data/years';
import { supabase } from '../lib/supabase';
import { currentConfig } from '../practice/estimate';

/** Lo que necesitan el inicio y la práctica del alumno. */
export type StudentContext = {
  group: Group | null;
  gradeConfig: GradeConfig;
  results: PracticeResult[];
  unlockedUpTo: number;
  texts: CustomText[];
};

function todayInMadrid(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
}

export async function loadStudentContext(db: SupabaseClient = supabase): Promise<StudentContext> {
  const { data: u } = await db.auth.getUser();
  const me = u.user?.id ?? '';
  const year = await getActiveYear(db);
  const groups = year ? await listGroups({ schoolYearId: year.id }, db) : [];
  const group = groups[0] ?? null;
  let gradeConfig = defaultConfig(group?.level ?? 'basica', 1);
  if (group) {
    const { data } = await db.from('evaluations').select('ordinal, starts_on, ends_on').eq('group_id', group.id);
    const evaluations = (data ?? []).map((e) => ({ ordinal: e.ordinal, startsOn: e.starts_on, endsOn: e.ends_on }));
    gradeConfig = currentConfig(group.level, evaluations, todayInMadrid());
  }
  const [results, unlockedUpTo, texts] = await Promise.all([listMyResults(Infinity, db), getUnlock(me, db), listTexts(db)]);
  return { group, gradeConfig, results, unlockedUpTo, texts: texts.filter((t) => t.forPractice) };
}
