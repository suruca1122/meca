/** Qué está haciendo el alumno ahora mismo. */
export type LiveActivity =
  | { kind: 'home' }
  | { kind: 'lesson'; lesson: number; exercise: number; total: number }
  | { kind: 'text'; title: string }
  | { kind: 'reinforcement' }
  | { kind: 'game'; title: string }
  | { kind: 'exam'; title: string; remainingS: number; leftWindow: number };

export type LiveExercise = {
  title: string; ppm: number; errors: number; passed: boolean; lesson?: number; exercise?: number; at: number;
  /** Con este ejercicio ha superado la lección. */
  lessonPassed?: boolean;
};

/** Estado que el alumno envía al canal del grupo (evento «status»). Las horas, en ms de su reloj. */
export type LiveStatus = {
  studentId: string;
  at: number;
  activity: LiveActivity;
  /** Del ejercicio en curso. */
  progress: number; ppm: number | null; accuracy: number | null; errors: number; keystrokes: number;
  lastKeyAt: number | null;
  sessionStartedAt: number;
  /** Tiempo escribiendo: suma de los huecos entre teclas de 10 s o menos. */
  activeMs: number;
  exercisesToday: LiveExercise[];
  /** Una muestra por minuto, como mucho 60. */
  ppmSamples: { at: number; ppm: number }[];
};

export type LiveProgress = Pick<LiveStatus, 'ppm' | 'accuracy' | 'progress' | 'errors' | 'keystrokes'>;
