import { useState, type FormEvent } from 'react';
import type { EvalMethod } from '@shared/grade';
import { createExam, type NewExam } from '../data/exams';
import type { EvaluationConfig } from '../data/grading';
import type { CustomText } from '../data/texts';
import { toSpanishError } from '../lib/errors';
import { madridToIso, todayInMadrid } from '../lib/madrid';
import { LESSONS } from '../practice/lessons';
import Dialog from '../ui/Dialog';

type Props = {
  evaluation: EvaluationConfig;
  method: EvalMethod;
  /** Textos propios y compartidos marcados para exámenes. */
  texts: CustomText[];
  create?: (e: NewExam) => Promise<unknown>;
  onClose: () => void;
  onCreated: () => void;
};

export default function ExamDialog({ evaluation, method, texts, create = createExam, onClose, onCreated }: Props) {
  const [title, setTitle] = useState('');
  const [source, setSource] = useState<'lesson' | 'custom'>('lesson');
  const [lesson, setLesson] = useState(1);
  const [exercise, setExercise] = useState(1);
  const [textId, setTextId] = useState(texts[0]?.id ?? '');
  const [minutes, setMinutes] = useState('3');
  const [day, setDay] = useState(todayInMadrid());
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [weight, setWeight] = useState('');
  const [allowBackspace, setAllowBackspace] = useState(false);
  const [showGrade, setShowGrade] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const weighted = method === 'weighted';
  const mins = Number(minutes);
  const w = weighted ? Number(weight.replace(',', '.') || '0') : 0;
  const badWindow = from !== '' && to !== '' && to <= from;
  const body = source === 'lesson' ? LESSONS[lesson - 1].exercises[exercise - 1]?.text : texts.find((t) => t.id === textId)?.body;
  const valid = title.trim() !== '' && !!body && Number.isInteger(mins) && mins >= 1 && mins <= 60 && day !== '' && from !== '' && to !== ''
    && !badWindow && Number.isFinite(w) && w >= 0 && w <= 100;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid || !body) return;
    setBusy(true);
    setError(null);
    try {
      await create({
        evaluationId: evaluation.id, title: title.trim(), source,
        lessonNumber: source === 'lesson' ? lesson : undefined, exerciseNumber: source === 'lesson' ? exercise : undefined,
        customTextId: source === 'custom' ? textId : undefined,
        timeLimitS: mins * 60, opensAt: madridToIso(day, from), closesAt: madridToIso(day, to),
        weight: w, allowBackspace, showGrade, body,
      });
      onCreated();
    } catch (err) {
      setError(toSpanishError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={`Nuevo examen · ${evaluation.name}`} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label className="field"><span>Título</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
        </label>
        <fieldset className="stack" style={{ border: 0, padding: 0, gap: 6 }}>
          <legend className="field"><span>Texto</span></legend>
          <label><input type="radio" name="source" checked={source === 'lesson'} onChange={() => setSource('lesson')} /> Lección de serie</label>
          <label><input type="radio" name="source" checked={source === 'custom'} onChange={() => setSource('custom')} disabled={texts.length === 0} /> Texto propio</label>
        </fieldset>
        {source === 'lesson' ? (
          <div className="row" style={{ gap: 12 }}>
            <label className="field half"><span>Lección</span>
              <select value={lesson} onChange={(e) => { setLesson(Number(e.target.value)); setExercise(1); }}>
                {LESSONS.map((l) => <option key={l.number} value={l.number}>{`${l.number} · ${l.title}`}</option>)}
              </select>
            </label>
            <label className="field half"><span>Ejercicio</span>
              <select value={exercise} onChange={(e) => setExercise(Number(e.target.value))}>
                {LESSONS[lesson - 1].exercises.map((x, i) => <option key={i} value={i + 1}>{`${i + 1} · ${x.title}`}</option>)}
              </select>
            </label>
          </div>
        ) : (
          <label className="field"><span>Texto propio</span>
            <select value={textId} onChange={(e) => setTextId(e.target.value)}>
              {texts.map((t) => <option key={t.id} value={t.id}>{t.ownerName ? `${t.title} (${t.ownerName})` : t.title}</option>)}
            </select>
          </label>
        )}
        <label className="field"><span>Tiempo máximo (minutos)</span>
          <input type="number" min={1} max={60} value={minutes} onChange={(e) => setMinutes(e.target.value)} required />
        </label>
        <div className="row" style={{ gap: 12 }}>
          <label className="field half"><span>Día</span><input type="date" value={day} onChange={(e) => setDay(e.target.value)} required /></label>
          <label className="field half"><span>Desde</span><input type="time" value={from} onChange={(e) => setFrom(e.target.value)} required /></label>
          <label className="field half"><span>Hasta</span><input type="time" value={to} onChange={(e) => setTo(e.target.value)} required /></label>
        </div>
        <p className="hint">Hora de Madrid. El alumno puede empezar dentro de la franja y tiene el tiempo máximo completo desde que empieza.</p>
        {badWindow && <p className="error">La hora de cierre debe ser posterior a la de apertura</p>}
        {weighted && (
          <label className="field"><span>Peso (%)</span>
            <input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </label>
        )}
        <label><input type="checkbox" checked={allowBackspace} onChange={(e) => setAllowBackspace(e.target.checked)} /> Permitir borrar</label>
        <label><input type="checkbox" checked={showGrade} onChange={(e) => setShowGrade(e.target.checked)} /> Los alumnos ven su nota</label>
        <p className="muted small">Un intento por alumno · se bloquea copiar y pegar · el profesor puede reabrir un examen.</p>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={!valid || busy}>Crear examen</button>
        </div>
      </form>
    </Dialog>
  );
}
