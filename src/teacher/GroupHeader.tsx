import type { Group } from '../data/groups';
import { formatDate, groupCode, levelName } from '../lib/format';

export default function GroupHeader({ group, showCount = true }: { group: Group; showCount?: boolean }) {
  return (
    <div>
      <div className="muted small" style={{ fontWeight: 600 }}>
        {`Grupo ${groupCode(group.level, group.number)} · ${levelName(group.level)} · Profesor/a: ${group.teacherName} · creado el ${formatDate(group.createdAt)}`}
      </div>
      <h1 style={{ marginTop: 4 }}>{group.name}</h1>
      {showCount && <div className="muted small" style={{ marginTop: 4 }}>{group.studentCount === 1 ? '1 estudiante' : `${group.studentCount} estudiantes`}</div>}
    </div>
  );
}
