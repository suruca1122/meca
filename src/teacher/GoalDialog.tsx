import { useState } from 'react';
import { saveGoal as saveGoalApi, type Goal, type GoalKind, type RewardKind } from '../data/motivation';
import { toSpanishError } from '../lib/errors';
import { todayInMadrid } from '../lib/madrid';
import { GOAL_PIECES } from '../motivation/avatar';
import { addDays } from '../motivation/streak';
import Dialog from '../ui/Dialog';

const KIND_LABELS: Record<GoalKind, string> = { minutes: 'Practicar minutos', ppm: 'Llegar a PPM', lessons: 'Terminar lecciones' };
const TARGET_LABELS: Record<GoalKind, string> = { minutes: 'Meta (minutos)', ppm: 'Meta (PPM)', lessons: 'Meta (hasta la lección)' };
const REWARD_LABELS: Record<RewardKind, string> = { xp: 'XP', trophy: 'Trofeo', piece: 'Pieza de avatar' };
const DEFAULT_TARGET: Record<GoalKind, string> = { minutes: '120', ppm: '150', lessons: '10' };

type Props = {
  groupId: string; goal?: Goal;
  save?: (g: Omit<Goal, 'id'> & { id?: string }) => Promise<Goal>;
  onClose: () => void; onDone: () => void;
};

/** Crear o editar un objetivo del grupo, con su premio. */
export default function GoalDialog({ groupId, goal, save = saveGoalApi, onClose, onDone }: Props) {
  const today = todayInMadrid();
  const [title, setTitle] = useState(goal?.title ?? '');
  const [kind, setKind] = useState<GoalKind>(goal?.kind ?? 'minutes');
  const [target, setTarget] = useState(goal ? String(goal.target) : DEFAULT_TARGET.minutes);
  const [startsOn, setStartsOn] = useState(goal?.startsOn ?? today);
  const [dueOn, setDueOn] = useState(goal?.dueOn ?? addDays(today, 7));
  const [rewardKind, setRewardKind] = useState<RewardKind>(goal?.rewardKind ?? 'xp');
  const [rewardValue, setRewardValue] = useState(goal?.rewardValue ?? '100');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function changeKind(k: GoalKind) {
    setKind(k);
    setTarget(DEFAULT_TARGET[k]);
  }
  function changeReward(k: RewardKind) {
    setRewardKind(k);
    setRewardValue(k === 'xp' ? '100' : k === 'piece' ? GOAL_PIECES[0].id : '');
  }

  function problem(): string | null {
    if (!title.trim()) return 'Escribe un título.';
    if (!startsOn || !dueOn) return 'Pon las dos fechas.';
    if (dueOn < startsOn) return 'La fecha de fin no puede ser anterior a la de inicio.';
    const n = Number(target);
    const max = kind === 'lessons' ? 20 : 100000;
    if (!Number.isInteger(n) || n < 1 || n > max) return kind === 'lessons' ? 'La meta tiene que ser un número entre 1 y 20.' : 'La meta tiene que ser un número mayor que 0.';
    if (!rewardValue.trim()) return 'Escribe el premio.';
    if (rewardKind === 'xp' && !(Number.isInteger(Number(rewardValue)) && Number(rewardValue) > 0 && Number(rewardValue) <= 5000)) return 'Los XP del premio tienen que ser un número entre 1 y 5000.';
    return null;
  }

  async function onSave() {
    const p = problem();
    setError(p);
    if (p) return;
    setBusy(true);
    try {
      await save({
        ...(goal ? { id: goal.id } : {}), groupId, title: title.trim(), kind, target: Number(target), startsOn, dueOn,
        rewardKind, rewardValue: rewardValue.trim(),
      });
      onDone();
    } catch (e) {
      setError(toSpanishError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={goal ? 'Editar objetivo' : 'Nuevo objetivo'} onClose={onClose}>
      <label className="field"><span>Título</span><input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} /></label>
      <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
        <label className="field"><span>Tipo</span>
          <select value={kind} onChange={(e) => changeKind(e.target.value as GoalKind)}>
            {(Object.keys(KIND_LABELS) as GoalKind[]).map((k) => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}
          </select>
        </label>
        <label className="field"><span>{TARGET_LABELS[kind]}</span><input inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
      </div>
      <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
        <label className="field"><span>Desde</span><input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} /></label>
        <label className="field"><span>Hasta</span><input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} /></label>
      </div>
      <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
        <label className="field"><span>Premio</span>
          <select value={rewardKind} onChange={(e) => changeReward(e.target.value as RewardKind)}>
            {(Object.keys(REWARD_LABELS) as RewardKind[]).map((k) => <option key={k} value={k}>{REWARD_LABELS[k]}</option>)}
          </select>
        </label>
        {rewardKind === 'piece' ? (
          <label className="field"><span>Pieza</span>
            <select value={rewardValue} onChange={(e) => setRewardValue(e.target.value)}>
              {GOAL_PIECES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        ) : (
          <label className="field"><span>{rewardKind === 'xp' ? 'Cantidad de XP' : 'Nombre del trofeo'}</span>
            <input value={rewardValue} maxLength={60} inputMode={rewardKind === 'xp' ? 'numeric' : undefined} onChange={(e) => setRewardValue(e.target.value)} />
          </label>
        )}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={onClose}>Cancelar</button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={onSave}>Guardar</button>
      </div>
    </Dialog>
  );
}
