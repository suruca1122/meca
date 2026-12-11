import { useState, type FormEvent } from 'react';
import { DEFAULT_DURATION_S, DURATIONS_S, MAX_RIDERS, MIN_RIDERS, notYetRun, topN } from '@shared/competition';
import type { Entry, NewRound, Person, Round } from '../data/competitions';
import type { CustomText } from '../data/texts';
import { toSpanishError } from '../lib/errors';
import { LESSONS } from '../practice/lessons';
import Dialog from '../ui/Dialog';

type Props = {
  members: Person[];
  /** Rondas ya creadas con sus resultados, para los atajos. */
  history: { round: Round; entries: Entry[] }[];
  texts: CustomText[];
  nextPosition: number;
  initial?: { round: Round; studentIds: string[] };
  save: (r: NewRound) => Promise<unknown>;
  onClose: () => void;
  onSaved: () => void;
};

const scoreOf = (e: Entry) => ({ studentId: e.studentId, netPpm: e.netPpm, accuracy: e.accuracy, errors: e.errors, disqualified: !!e.disqualifiedReason });

/** Crear o editar una ronda: texto, duración y participantes (de 2 a 50) elegidos entre los inscritos. */
export default function RoundDialog({ members, history, texts, nextPosition, initial, save, onClose, onSaved }: Props) {
  const r0 = initial?.round;
  const examTexts = texts.filter((t) => t.forExam);
  const [name, setName] = useState(r0?.name ?? `Ronda ${nextPosition}`);
  const [duration, setDuration] = useState(r0?.durationS ?? DEFAULT_DURATION_S);
  const [source, setSource] = useState<'lesson' | 'custom'>(r0?.source ?? 'lesson');
  const [lesson, setLesson] = useState(r0?.lessonNumber ?? 1);
  const [exercise, setExercise] = useState(r0?.exerciseNumber ?? 1);
  const [textId, setTextId] = useState(r0?.customTextId ?? examTexts[0]?.id ?? '');
  const [allowBackspace, setAllowBackspace] = useState(r0?.allowBackspace ?? false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(initial?.studentIds ?? (members.length <= MAX_RIDERS ? members.map((m) => m.studentId) : [])));
  const [howMany, setHowMany] = useState('8');
  const finished = history.filter((h) => h.round.startsAt);
  const [fromRound, setFromRound] = useState(finished[finished.length - 1]?.round.id ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const body = source === 'lesson' ? LESSONS[lesson - 1]?.exercises[exercise - 1]?.text : examTexts.find((t) => t.id === textId)?.body;
  const count = picked.size;
  const valid = name.trim() !== '' && !!body && count >= MIN_RIDERS && count <= MAX_RIDERS;
  const memberIds = members.map((m) => m.studentId);
  const only = (ids: string[]) => setPicked(new Set(ids.filter((id) => memberIds.includes(id))));

  function toggle(id: string) {
    const next = new Set(picked);
    if (next.has(id)) next.delete(id); else next.add(id);
    setPicked(next);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid || !body) return;
    setBusy(true);
    setError(null);
    try {
      await save({
        name: name.trim(), durationS: duration, source, lessonNumber: source === 'lesson' ? lesson : undefined,
        exerciseNumber: source === 'lesson' ? exercise : undefined, customTextId: source === 'custom' ? textId : undefined,
        body, allowBackspace, studentIds: memberIds.filter((id) => picked.has(id)),
      });
      onSaved();
    } catch (err) {
      setError(toSpanishError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={r0 ? `Editar ${r0.name}` : 'Nueva ronda'} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <div className="row" style={{ gap: 12 }}>
          <label className="field half"><span>Nombre</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          </label>
          <label className="field half"><span>Duración</span>
            <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
              {DURATIONS_S.map((s) => <option key={s} value={s}>{`${s / 60} ${s === 60 ? 'minuto' : 'minutos'}`}</option>)}
            </select>
          </label>
        </div>
        <fieldset className="stack" style={{ border: 0, padding: 0, gap: 6 }}>
          <legend className="field"><span>Texto</span></legend>
          <label><input type="radio" name="source" checked={source === 'lesson'} onChange={() => setSource('lesson')} /> Lección de serie</label>
          <label><input type="radio" name="source" checked={source === 'custom'} onChange={() => setSource('custom')} disabled={examTexts.length === 0} /> Texto propio</label>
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
              {examTexts.map((t) => <option key={t.id} value={t.id}>{t.ownerName ? `${t.title} (${t.ownerName})` : t.title}</option>)}
            </select>
          </label>
        )}
        <label><input type="checkbox" checked={allowBackspace} onChange={(e) => setAllowBackspace(e.target.checked)} /> Permitir borrar</label>

        <fieldset className="stack" style={{ border: 0, padding: 0, gap: 8 }}>
          <legend className="field"><span>Participantes</span></legend>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <button type="button" className="btn" onClick={() => only(memberIds)}>Todos los inscritos</button>
            <button type="button" className="btn" onClick={() => only(notYetRun(memberIds, history.map((h) => ({ entries: h.entries }))))}>
              Los que no han corrido todavía
            </button>
            <button type="button" className="btn" onClick={() => setPicked(new Set())}>Ninguno</button>
          </div>
          {finished.length > 0 && (
            <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <label className="field" style={{ width: 90 }}><span>Cuántos</span>
                <input type="number" min={1} max={MAX_RIDERS} value={howMany} onChange={(e) => setHowMany(e.target.value)} />
              </label>
              <label className="field"><span>De la ronda</span>
                <select value={fromRound} onChange={(e) => setFromRound(e.target.value)}>
                  {finished.map((h) => <option key={h.round.id} value={h.round.id}>{h.round.name}</option>)}
                </select>
              </label>
              <button type="button" className="btn" disabled={!/^\d+$/.test(howMany)}
                onClick={() => only(topN((finished.find((h) => h.round.id === fromRound)?.entries ?? []).map(scoreOf), Number(howMany)))}>
                Los primeros
              </button>
            </div>
          )}
          <p className={count < MIN_RIDERS || count > MAX_RIDERS ? 'error' : 'muted'} aria-live="polite">
            {`${count} ${count === 1 ? 'participante' : 'participantes'} (de 2 a 50)`}
          </p>
          {count > MAX_RIDERS && <p className="muted small">Reparte a la gente en varias rondas: «Los que no han corrido todavía» marca a quien falta.</p>}
          <ul className="plain-list" style={{ maxHeight: 260, overflow: 'auto', columns: 2 }}>
            {members.map((m) => (
              <li key={m.studentId}>
                <label>
                  <input type="checkbox" aria-label={m.fullName} checked={picked.has(m.studentId)} onChange={() => toggle(m.studentId)} />
                  {` ${m.fullName}`} <span className="muted small">{`${m.centre} · ${m.groupName}`}</span>
                </label>
              </li>
            ))}
          </ul>
          {members.length === 0 && <p className="muted">Primero añade grupos e inscritos a la competición.</p>}
        </fieldset>

        {error && <p role="alert" className="error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={!valid || busy}>Guardar</button>
        </div>
      </form>
    </Dialog>
  );
}
