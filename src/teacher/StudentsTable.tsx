import AccountActions from '../admin/AccountActions';
import type { Person } from '../data/people';

export default function StudentsTable({ students, onChanged }: { students: Person[]; onChanged: () => void }) {
  if (students.length === 0) return <p className="muted">Este grupo aún no tiene alumnos. Pulsa «+ Añadir alumno».</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Alumno</th><th>Usuario</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id}>
              <td><strong>{s.fullName}</strong></td>
              <td className="muted">{s.username}</td>
              <td>{s.active ? 'Activo' : <span className="error">De baja</span>}</td>
              <td><AccountActions person={s} onChanged={onChanged} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
