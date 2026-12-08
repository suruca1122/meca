import { evaluationGrade } from '@shared/grade';
import type { Exam, StudentExamRow } from '../data/exams';
import type { EvaluationConfig } from '../data/grading';
import type { Group } from '../data/groups';
import type { Person } from '../data/people';
import { formatDate, groupCode } from '../lib/format';
import type { Cell, Sheet } from '../lib/xlsx';
import { STATE_LABELS, type StudentState, type StudentStats } from './stats';

export type PracticeLine = { student: Person; lesson: number; stats: StudentStats; state: StudentState };

type Input = { evaluation: EvaluationConfig; students: Person[]; exams: Exam[]; examRows: Record<string, StudentExamRow[]>; practice: PracticeLine[] };

/** Hojas «Notas» y «Práctica» (decisión 7). Las notas van como números: Excel pone la coma al mostrarlas. */
export function groupWorkbook({ evaluation, students, exams, examRows, practice }: Input): Sheet[] {
  const notas: Cell[][] = [['Estudiante', 'Usuario', ...exams.map((e) => e.title), 'Nota final']];
  for (const s of students) {
    const cells = exams.map((e) => examRows[e.id]?.find((r) => r.student.id === s.id) ?? null);
    const final = evaluationGrade(exams.map((e, i) => ({ grade: cells[i]?.grade ?? null, weight: e.weight, opensAt: e.opensAt })), evaluation.method);
    notas.push([s.fullName, s.username, ...cells.map((c): Cell => (c?.grade != null ? c.grade : c?.status === 'absent' ? 'No presentado' : null)), final]);
  }
  const practica: Cell[][] = [['Estudiante', 'Usuario', 'Lección', 'Mejor PPM', '% de errores', 'Minutos practicados', 'Ejercicios', 'Última práctica', 'Estado']];
  for (const p of practice) {
    const st = p.stats;
    practica.push([
      p.student.fullName, p.student.username, p.lesson,
      st.bestPpm === null ? null : Math.round(st.bestPpm),
      st.errorRate === null ? null : Math.round(st.errorRate * 1000) / 10,
      Math.round(st.practiceMs / 60_000), st.exercises,
      st.lastPracticeAt ? formatDate(st.lastPracticeAt) : null,
      STATE_LABELS[p.state],
    ]);
  }
  return [{ name: 'Notas', rows: notas }, { name: 'Práctica', rows: practica }];
}

/** Sin tildes ni «ª»: algunos navegadores descartan el nombre entero si los lleva y el archivo baja como «download». */
export function exportFileName(group: Pick<Group, 'level' | 'number'>, evaluation: Pick<EvaluationConfig, 'name'>): string {
  const plain = (s: string) => s.replace(/ª/g, 'a').replace(/º/g, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '');
  return `Meca-Rey ${plain(groupCode(group.level, group.number))} - ${plain(evaluation.name)}.xlsx`;
}
