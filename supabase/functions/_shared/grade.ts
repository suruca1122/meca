// Cálculo de la nota de un ejercicio (apartado 5.2 de la spec), compartido por la web (Vite)
// y las funciones del servidor (Deno). No debe importar nada.

export type Level = 'basica' | 'medio' | 'superior';

/** Tablas de una evaluación: índice 0 = nota 1 … índice 9 = nota 10. */
export type GradeConfig = { minPpm: number[]; allowedErrors: number[]; penalty: number };

export type GradeResult = { grade: number; ppmGrade: number; step: number; allowed: number; excess: number };

/** PPM mínimas por defecto para cada nota (apartado 5.1): [1ª, 2ª, 3ª evaluación]. */
export const DEFAULT_MIN_PPM: Record<Level, [number[], number[], number[]]> = {
  basica: [
    [30, 40, 45, 50, 60, 70, 75, 85, 90, 100],
    [40, 50, 60, 65, 75, 85, 95, 100, 110, 120],
    [50, 60, 70, 80, 90, 100, 110, 120, 130, 140],
  ],
  medio: [
    [40, 50, 60, 70, 80, 90, 100, 110, 120, 130],
    [60, 75, 90, 105, 120, 135, 150, 170, 185, 200],
    [80, 95, 110, 125, 140, 155, 170, 190, 205, 220],
  ],
  superior: [
    [60, 70, 85, 100, 110, 120, 135, 145, 160, 170],
    [80, 100, 115, 130, 150, 170, 185, 205, 220, 240],
    [100, 120, 140, 160, 180, 200, 220, 240, 260, 280],
  ],
};

export const DEFAULT_ALLOWED_ERRORS = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3];
export const DEFAULT_PENALTY = 0.5;

export function defaultConfig(level: Level, ordinal: number): GradeConfig {
  const i = Math.min(Math.max(Math.trunc(ordinal), 1), 3) - 1;
  return { minPpm: [...DEFAULT_MIN_PPM[level][i]], allowedErrors: [...DEFAULT_ALLOWED_ERRORS], penalty: DEFAULT_PENALTY };
}

const round2 = (x: number) => Math.round(x * 100) / 100;

export function gradeExercise(ppm: number, errors: number, cfg: GradeConfig): GradeResult {
  const t = cfg.minPpm;
  let ppmGrade: number;
  let step: number;
  if (ppm < t[0]) {
    ppmGrade = 1;
    step = 1;
  } else if (ppm >= t[9]) {
    ppmGrade = 10;
    step = 10;
  } else {
    let n = 1; // nota más alta con PPM_mín(n) ≤ PPM
    while (n < 9 && t[n] <= ppm) n++;
    step = n;
    ppmGrade = n + (ppm - t[n - 1]) / (t[n] - t[n - 1]);
  }
  const allowed = cfg.allowedErrors[step - 1];
  const excess = Math.max(0, errors - allowed);
  const grade = Math.min(10, Math.max(1, ppmGrade - excess * cfg.penalty));
  return { grade: round2(grade), ppmGrade: round2(ppmGrade), step, allowed, excess };
}

export function formatGrade(n: number): string {
  return String(round2(n)).replace('.', ',');
}

// ── Nota de la evaluación (apartado 5.3) ──────────────────────────────────────────────

export type EvalMethod = 'mean' | 'best' | 'last' | 'weighted';

/** Nota de un examen para la evaluación. `grade: null` = no presentado (no cuenta). */
export type ExamGrade = { grade: number | null; weight: number; opensAt: string };

export function evaluationGrade(exams: ExamGrade[], method: EvalMethod): number | null {
  const done = exams.filter((e): e is ExamGrade & { grade: number } => e.grade !== null);
  if (done.length === 0) return null;
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  switch (method) {
    case 'best':
      return round2(Math.max(...done.map((e) => e.grade)));
    case 'last':
      return round2([...done].sort((a, b) => Date.parse(b.opensAt) - Date.parse(a.opensAt))[0].grade);
    case 'weighted': {
      // Si los pesos no suman 100, se reparten en proporción; si todos son 0, es la media.
      const total = done.reduce((a, e) => a + Math.max(0, e.weight), 0);
      if (total === 0) return round2(mean(done.map((e) => e.grade)));
      return round2(done.reduce((a, e) => a + e.grade * Math.max(0, e.weight), 0) / total);
    }
    default:
      return round2(mean(done.map((e) => e.grade)));
  }
}

// ── Comprobación de progresividad (avisa, no impide guardar) ─────────────────────────

export function progressionWarnings(cfg: GradeConfig): string[] {
  const out: string[] = [];
  for (let n = 2; n <= 10; n++) {
    if (cfg.minPpm[n - 1] <= cfg.minPpm[n - 2]) out.push(`La nota ${n} pide las mismas PPM o menos que la nota ${n - 1}`);
    if (cfg.allowedErrors[n - 1] > cfg.allowedErrors[n - 2]) out.push(`La nota ${n} perdona más errores que la nota ${n - 1}`);
  }
  return out;
}

/** Cada fila debe pedir más PPM que la anterior en cada nota (evaluaciones sucesivas, o niveles). */
export function crossWarnings(rows: { label: string; cfg: GradeConfig }[]): string[] {
  const out: string[] = [];
  for (let i = 1; i < rows.length; i++) {
    for (let n = 1; n <= 10; n++) {
      if (rows[i].cfg.minPpm[n - 1] <= rows[i - 1].cfg.minPpm[n - 1]) {
        out.push(`${rows[i].label} pide menos o igual que ${rows[i - 1].label} en la nota ${n}`);
      }
    }
  }
  return out;
}
