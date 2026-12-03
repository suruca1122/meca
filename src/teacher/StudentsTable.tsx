import { useState } from 'react';
import AccountActions from '../admin/AccountActions';
import type { Person } from '../data/people';
import UnlockDialog from './UnlockDialog';

type Props = { students: Person[]; lessons?: Record<string, number>; onChanged: () => void };

export default function StudentsTable({ students, lessons = {}, onChanged }: Props) {
  const [unlocking, setUnlocking] = useState<Person | null>(null);
  if (students.length === 0) return <p className="muted">Este grupo aún no tiene alumnos. Pulsa «+ Añadir alumno».</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Alumno</th><th>Usuario</th><th>Lección</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id}>
              <td><strong>{s.fullName}</strong></td>
              <td className="muted">{s.username}</td>
              <td>{lessons[s.id] ?? 1}</td>
              <td>{s.active ? 'Activo' : <span className="error">De baja</span>}</td>
              <td>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn" onClick={() => setUnlocking(s)}>Abrir lecciones</button>
                  <AccountActions person={s} onChanged={onChanged} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {unlocking && (
        <UnlockDialog
          studentId={unlocking.id}
          studentName={unlocking.fullName}
          current={lessons[unlocking.id] ?? 1}
          onClose={() => setUnlocking(null)}
          onDone={() => { setUnlocking(null); onChanged(); }}
        />
      )}
    </div>
  );
}
