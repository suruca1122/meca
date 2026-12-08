import type { Group } from '../data/groups';
import type { Person } from '../data/people';
import GroupChip from '../ui/GroupChip';

type Teacher = Person & { groups: Group[] };

export default function TeachersTable({ teachers, selectedId, onSelect }: { teachers: Teacher[]; selectedId?: string; onSelect: (id: string) => void }) {
  if (teachers.length === 0) return <p className="muted">Todavía no hay docentes. Da de alta la primera cuenta.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Docente</th><th>Grupos</th><th>Estudiantes</th><th>Estado</th></tr></thead>
        <tbody>
          {teachers.map((t) => (
            <tr key={t.id} className={t.id === selectedId ? 'selected' : undefined} onClick={() => onSelect(t.id)} style={{ cursor: 'pointer' }}>
              <td>
                <button type="button" className="btn-link" onClick={() => onSelect(t.id)}>{t.fullName}</button>
                <div className="muted small">Usuario: {t.username}</div>
              </td>
              <td><div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{t.groups.map((g) => <GroupChip key={g.id} level={g.level} number={g.number} />)}</div></td>
              <td>{t.groups.reduce((a, g) => a + g.studentCount, 0)}</td>
              <td>{t.active ? 'Activo' : <span className="error">De baja</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
