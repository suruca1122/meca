import { defaultConfig } from '@shared/grade';
import type { Group } from '../../src/data/groups';
import type { StudentContext } from '../../src/student/context';

export const group = { id: 'g1', level: 'medio', number: 1, name: '1º GM Gestión Administrativa', teacherName: 'Carmen Navarro' } as Group;

/** Contexto de alumno vacío, con grupo, para pruebas de pantallas. */
export function studentCtx(over: Partial<StudentContext> = {}): StudentContext {
  return {
    group, gradeConfig: defaultConfig('medio', 2), results: [], unlockedUpTo: 1, texts: [], exams: [],
    settings: { comparison: 'improvement', showCars: false, minAccuracy: 0.9, lessonMinPpm: 0 }, goals: [], avatar: null, evaluationName: '2ª evaluación',
    period: { from: '2027-01-08', to: '2027-03-20' }, board: [], games: [], gameBoard: [], ...over,
  };
}
