import { useState } from 'react';
import AccountActions from '../admin/AccountActions';
import type { Person } from '../data/people';
import { formatDuration, formatRate } from '../lib/format';
import { LESSONS } from '../practice/lessons';
import { STATE_LABELS, type StudentState } from './stats';
import UnlockDialog from './UnlockDialog';

/** Una fila de la tabla del panel, ya calculada. */
export type OverviewRow = {
  student: Person; exam: string; bestPpm: number | null; errorRate: number | null; practiceMs: number;
  lesson: number; state: StudentState; lastSeen: string;
  /** Prácticas anómalas en la evaluación (muy rápidas y con muchos errores). */
  review?: number;
};

const TONE: Record<StudentState, string> = { up_to_date: 'ok', stalled: 'warn', not_practising: 'bad', missing_exam: 'warn' };

type Props = { rows: OverviewRow[]; selectedId?: string; onSelect: (id: string) => void; onChanged: () => void };

export default function StudentsTable({ rows, selectedId, onSelect, onChanged }: Props) {
  const [unlocking, setUnlocking] = useState<OverviewRow | null>(null);
  if (rows.length === 0) return <p className="muted">Este grupo aún no tiene estudiantes. Pulsa «+ Añadir estudiante».</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Estudiante</th><th>Examen</th><th>Mejor PPM</th><th>Errores</th><th>Práctica</th><th>Lección</th><th>Estado</th>
            <th><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.student.id} className={r.student.id === selectedId ? 'selected' : ''}>
              <td>
                <button type="button" className="link-button" onClick={() => onSelect(r.student.id)}>{r.student.fullName}</button>
                <div className="muted small">{`Últ. conexión: ${r.lastSeen}`}</div>
                {!r.student.active && <div className="error small">De baja</div>}
              </td>
              <td>{r.exam}</td>
              <td>{r.bestPpm === null ? '—' : Math.round(r.bestPpm)}</td>
              <td>{r.errorRate === null ? '—' : formatRate(r.errorRate)}</td>
              <td>{r.practiceMs ? formatDuration(r.practiceMs) : '—'}</td>
              <td>{`${r.lesson} / ${LESSONS.length}`}</td>
              <td>
                <span className={`tag ${TONE[r.state]}`}>{STATE_LABELS[r.state]}</span>
                {!!r.review && (
                  <> <span className="tag bad tag-wrap" title={`${r.review} ${r.review === 1 ? 'práctica anómala' : 'prácticas anómalas'}: muy rápida y con muchos errores`}>Revisar prácticas</span></>
                )}
              </td>
              <td>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn" onClick={() => setUnlocking(r)}>Abrir lecciones</button>
                  <AccountActions person={r.student} onChanged={onChanged} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {unlocking && (
        <UnlockDialog
          studentId={unlocking.student.id}
          studentName={unlocking.student.fullName}
          current={unlocking.lesson}
          onClose={() => setUnlocking(null)}
          onDone={() => { setUnlocking(null); onChanged(); }}
        />
      )}
    </div>
  );
}
