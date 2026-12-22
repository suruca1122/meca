import type { SupabaseClient } from '@supabase/supabase-js';
import type { GradeConfig } from '@shared/grade';
import { defaultConfig } from '@shared/grade';
import { listMyExams, type MyExam } from '../data/exams';
import { listEvaluations } from '../data/grading';
import { gameBoard, listMyGames, type GameBoardRow, type GameResult } from '../data/games';
import { listGroups, type Group } from '../data/groups';
import {
  DEFAULT_SETTINGS, getAvatar, getGroupSettings, groupBoard, listGoals,
  type AvatarConfig, type BoardRow, type Goal, type GroupSettings,
} from '../data/motivation';
import { getGroupUnlock, getUnlock, listMyResults, type PracticeResult } from '../data/practice';
import { listTexts, type CustomText } from '../data/texts';
import { getActiveYear } from '../data/years';
import { supabase } from '../lib/supabase';
import { isoToMadrid, madridToIso, todayInMadrid } from '../lib/madrid';
import { currentEvaluation } from '../practice/estimate';
import { passRuleOf } from '../practice/passRule';
import { effectiveUnlock, type PassRule } from '../practice/progress';
import { addDays } from '../motivation/streak';
import { evaluationPeriod, type Period } from '../teacher/stats';

/** Lo que necesitan el inicio y la práctica del alumno. */
export type StudentContext = {
  group: Group | null;
  gradeConfig: GradeConfig;
  results: PracticeResult[];
  unlockedUpTo: number;
  texts: CustomText[];
  exams: MyExam[];
  /** Motivación (plan 5). */
  settings: GroupSettings;
  goals: Goal[];
  avatar: AvatarConfig | null;
  evaluationName: string | null;
  period: Period;
  board: BoardRow[];
  /** Regla para superar ejercicios de lección: precisión y velocidad mínimas del grupo. */
  passRule?: PassRule;
  /** Minijuegos (plan 6). */
  games: GameResult[];
  gameBoard: GameBoardRow[];
};

/** Lunes de la semana de `today` ('aaaa-mm-dd'). */
export function mondayOf(today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return addDays(today, -dow);
}

export async function loadStudentContext(db: SupabaseClient = supabase): Promise<StudentContext> {
  const { data: u } = await db.auth.getUser();
  const me = u.user?.id ?? '';
  const today = todayInMadrid();
  const year = await getActiveYear(db);
  const groups = year ? await listGroups({ schoolYearId: year.id }, db) : [];
  const group = groups[0] ?? null;
  let gradeConfig = defaultConfig(group?.level ?? 'basica', 1);
  let evaluationName: string | null = null;
  let period: Period = { from: null, to: null };
  let evaluations: Awaited<ReturnType<typeof listEvaluations>> = [];
  if (group) {
    evaluations = await listEvaluations(group.id, db);
    const ev = currentEvaluation(evaluations, today);
    if (ev) {
      gradeConfig = ev.config;
      evaluationName = ev.name;
      period = evaluationPeriod(ev, isoToMadrid(group.createdAt).date);
    }
  }
  const since = period.from ? madridToIso(period.from, '00:00') : '2000-01-01T00:00:00Z';
  const weekStart = madridToIso(mondayOf(today), '00:00');
  const [results, own, groupUnlock, texts, exams, settings, goals, avatar, board, games, gBoard] = await Promise.all([
    listMyResults(Infinity, db), getUnlock(me, db), group ? getGroupUnlock(group.id, db) : Promise.resolve(1),
    listTexts(db), group ? listMyExams(db) : Promise.resolve([]),
    group ? getGroupSettings(group.id, db) : Promise.resolve({ ...DEFAULT_SETTINGS }),
    group ? listGoals(group.id, db) : Promise.resolve([]),
    me ? getAvatar(me, db) : Promise.resolve(null),
    group ? groupBoard(group.id, since, weekStart, db) : Promise.resolve([]),
    listMyGames(db), group ? gameBoard(group.id, since, db) : Promise.resolve([]),
  ]);
  return {
    group, gradeConfig, results, unlockedUpTo: effectiveUnlock(own, groupUnlock), texts: texts.filter((t) => t.forPractice), exams,
    settings, goals, avatar, evaluationName, period, board, games, gameBoard: gBoard,
    passRule: passRuleOf(settings, evaluations, group?.level ?? 'basica'),
  };
}
