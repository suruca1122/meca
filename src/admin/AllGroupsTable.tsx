import { formatDate } from '../lib/format';
import type { Group } from '../data/groups';
import { sortGroups } from '../data/groups';
import GroupChip from '../ui/GroupChip';

type Props = { yearName: string; groups: Group[]; onChangeTeacher: (groupId: string) => void; selectedTeacherId?: string };

export default function AllGroupsTable({ yearName, groups, onChangeTeacher, selectedTeacherId }: Props) {
  return (
    <section className="card" aria-labelledby="all-groups">
      <div className="section-head">
        <div>
          <h2 id="all-groups">Todos los grupos · curso {yearName}</h2>
          <p className="muted small">El número se asigna solo al crear el grupo, por orden dentro de cada nivel, y no cambia aunque cambie de docente.</p>
        </div>
      </div>
      {groups.length === 0 ? (
        <p className="muted">Todavía no hay grupos. Los crea el profesorado desde su panel.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Grupo</th><th>Nombre</th><th>Docente</th><th>Estudiantes</th><th>Fecha de creación</th><th><span className="sr-only">Acciones</span></th></tr>
            </thead>
            <tbody>
              {sortGroups(groups).map((g) => (
                <tr key={g.id} className={g.teacherId === selectedTeacherId ? 'selected' : undefined}>
                  <td><GroupChip level={g.level} number={g.number} /></td>
                  <td><strong>{g.name}</strong></td>
                  <td>{g.teacherName}</td>
                  <td>{g.studentCount}</td>
                  <td className="muted">{formatDate(g.createdAt)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button type="button" className="btn" onClick={() => onChangeTeacher(g.id)}>Cambiar docente</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
