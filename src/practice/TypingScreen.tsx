import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { GradeConfig } from '@shared/grade';
import { isTypingKey, type KeyInput } from './engine';
import Keyboard from './Keyboard';
import StatsBar from './StatsBar';
import TextView from './TextView';
import { useTyping, type FinishedPractice } from './useTyping';
import type { LiveProgress } from '../live/types';

type Props = {
  title: string;
  subtitle: string;
  text: string;
  /** Sin ella no se muestra la nota estimada. */
  gradeConfig?: GradeConfig;
  allowBackspace?: boolean;
  onFinish: (r: FinishedPractice) => void;
  /** false: sin teclado de ayuda ni botón para mostrarlo (exámenes). */
  showKeyboard?: boolean;
  hideLiveGrade?: boolean;
  /** Cada tecla que escribe o borra, con el instante de clock. */
  onKey?: (k: KeyInput) => void;
  clock?: () => number;
  /** Teclas ya escritas que se reaplican al empezar (continuar un examen). */
  replay?: KeyInput[];
  /** Tras cada tecla: ritmo, precisión y avance (para «En clase ahora»). */
  onProgress?: (p: LiveProgress) => void;
  /** Botones extra en la cabecera (en la práctica: «Reiniciar» y «Salir»). */
  actions?: ReactNode;
  /** Una línea bajo el título (por ejemplo, qué hace falta para superar el ejercicio). */
  note?: ReactNode;
};

const KB_KEY = 'meca.keyboard';

export default function TypingScreen({
  title, subtitle, text, gradeConfig, allowBackspace = true, onFinish, showKeyboard = true, hideLiveGrade = false, onKey, clock, replay, onProgress, actions, note,
}: Props) {
  const { state, stats, press } = useTyping(text, allowBackspace, onFinish, { clock, replay });
  const [kbPref, setShowKb] = useState(() => localStorage.getItem(KB_KEY) !== 'hidden');
  const showKb = showKeyboard && kbPref;
  const area = useRef<HTMLDivElement>(null);

  useEffect(() => area.current?.focus(), []);

  const report = useRef(onProgress);
  useEffect(() => { report.current = onProgress; });
  useEffect(() => {
    if (state.keystrokes === 0) return;
    report.current?.({ ppm: stats.ppm, accuracy: stats.accuracy, progress: stats.progress, errors: state.errors, keystrokes: state.keystrokes });
  }, [state.keystrokes, state.typed]); // eslint-disable-line react-hooks/exhaustive-deps

  // Avisa antes de perder un ejercicio empezado.
  const dirty = state.typed.length > 0 && !state.finished;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const input = { key: e.key, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey, at: clock ? clock() : performance.now() };
    if (!isTypingKey(input)) return;
    e.preventDefault();
    if (state.finished) return;
    onKey?.(input);
    press(input);
  }

  function toggleKb() {
    localStorage.setItem(KB_KEY, showKb ? 'hidden' : 'shown');
    setShowKb(!showKb);
  }

  return (
    <section className="typing-screen stack">
      <header className="typing-head">
        <div>
          <p className="muted small">{subtitle}</p>
          <h1>{title}</h1>
          {note && <p className="small">{note}</p>}
        </div>
        <div className="row typing-actions">
          {actions}
          {showKeyboard && <button type="button" className="btn" onClick={toggleKb}>{showKb ? 'Ocultar teclado' : 'Mostrar teclado'}</button>}
        </div>
      </header>
      <StatsBar {...stats} started={state.firstAt !== null} gradeConfig={hideLiveGrade ? undefined : gradeConfig} />
      <div
        ref={area}
        className="typing-area card"
        role="application"
        aria-label="Zona de escritura"
        aria-describedby="typing-help"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPaste={(e) => e.preventDefault()}
        onDrop={(e) => e.preventDefault()}
      >
        <TextView state={state} />
        <p id="typing-help" className="small muted">
          {state.firstAt === null ? 'Empieza a escribir cuando quieras: el tiempo cuenta desde la primera tecla.' : `${Math.round(stats.progress * 100)} % del texto`}
        </p>
      </div>
      {showKb && <Keyboard next={state.finished ? undefined : state.target[state.typed.length]} />}
    </section>
  );
}
