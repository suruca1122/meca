import type { SupabaseClient } from '@supabase/supabase-js';
import type { GradeConfig } from '@shared/grade';
import { defaultConfig } from '@shared/grade';
import { listMyExams, type MyExam } from '../data/exams';
import { listEvaluations } from '../data/grading';
import { listGroups, type Group } from '../data/groups';
import { getGroupUnlock, getUnlock, listMyResults, type PracticeResult } from '../data/practice';
import { listTexts, type CustomText } from '../data/texts';
import { getActiveYear } from '../data/years';
import { supabase } from '../lib/supabase';
import { todayInMadrid } from '../lib/madrid';
import { currentConfig } from '../practice/estimate';
import { effectiveUnlock } from '../practice/progress';

/** Lo que necesitan el inicio y la práctica del alumno. */
export type StudentContext = {
  group: Group | null;
  gradeConfig: GradeConfig;
  results: PracticeResult[];
  unlockedUpTo: number;
  texts: CustomText[];
  exams: MyExam[];
};

export async function loadStudentContext(db: SupabaseClient = supabase): Promise<StudentContext> {
  const { data: u } = await db.auth.getUser();
  const me = u.user?.id ?? '';
  const year = await getActiveYear(db);
  const groups = year ? await listGroups({ schoolYearId: year.id }, db) : [];
  const group = groups[0] ?? null;
  let gradeConfig = defaultConfig(group?.level ?? 'basica', 1);
  if (group) {
    const evaluations = await listEvaluations(group.id, db);
    if (evaluations.length) gradeConfig = currentConfig(evaluations, todayInMadrid());
  }
  const [results, own, groupUnlock, texts, exams] = await Promise.all([
    listMyResults(Infinity, db), getUnlock(me, db), group ? getGroupUnlock(group.id, db) : Promise.resolve(1),
    listTexts(db), group ? listMyExams(db) : Promise.resolve([]),
  ]);
  return { group, gradeConfig, results, unlockedUpTo: effectiveUnlock(own, groupUnlock), texts: texts.filter((t) => t.forPractice), exams };
}
