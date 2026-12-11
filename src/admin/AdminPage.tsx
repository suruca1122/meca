import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { listGroups, type Group } from '../data/groups';
import { listTeachers, type Person } from '../data/people';
import { createYear, getActiveYear, type SchoolYear } from '../data/years';
import { formatDate, LEVELS, levelShort } from '../lib/format';
import { toSpanishError } from '../lib/errors';
import AppShell from '../ui/AppShell';
import GroupChip from '../ui/GroupChip';
import AccountActions from './AccountActions';
import AllGroupsTable from './AllGroupsTable';
import ChangeTeacherDialog from './ChangeTeacherDialog';
import CreateTeacherDialog from './CreateTeacherDialog';
import TeachersTable from './TeachersTable';

type Teacher = Person & { groups: Group[] };

function CreateYearCard({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState('2026-27');
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await createYear(name);
      onCreated();
    } catch (err) {
      setError(toSpanishError(err));
    }
  }
  return (
    <form className="card stack" onSubmit={submit} style={{ maxWidth: 480 }}>
      <h2>Crea el curso escolar para empezar</h2>
      <p className="muted">Los grupos y el alumnado se organizan por curso escolar.</p>
      <label className="field"><span>Curso</span><input value={name} onChange={(e) => setName(e.target.value)} required maxLength={20} /></label>
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" className="btn btn-primary">Crear curso</button>
    </form>
  );
}

export default function AdminPage() {
  const [year, setYear] = useState<SchoolYear | null | undefined>(undefined);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [creating, setCreating] = useState(false);
  const [changing, setChanging] = useState<Group | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const y = await getActiveYear();
      setYear(y);
      if (!y) return;
      const [t, g] = await Promise.all([listTeachers(), listGroups({ schoolYearId: y.id })]);
      setTeachers(t);
      setGroups(g);
      setSelectedId((cur) => cur ?? t[0]?.id);
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const selected = teachers.find((t) => t.id === selectedId);
  const byLevel = LEVELS.map((l) => `${groups.filter((g) => g.level === l).length} ${levelShort(l)}`).join(' · ');
  const students = groups.reduce((a, g) => a + g.studentCount, 0);

  return (
    <AppShell>
      {error && <p role="alert" className="error">{error}</p>}
      {year === undefined ? (
        <p className="loading">Cargando…</p>
      ) : year === null ? (
        <CreateYearCard onCreated={load} />
      ) : (
        <>
          <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
            <Link to="/admin/competiciones" className="btn">Competiciones</Link>
            <Link to="/admin/nota" className="btn">Valores de la nota</Link>
          </div>
          <div className="kpis">
            <div className="card"><div className="kpi-label">Profesores</div><div className="kpi-value">{teachers.length}</div><div className="muted small">{teachers.filter((t) => t.active).length} activos</div></div>
            <div className="card"><div className="kpi-label">Grupos</div><div className="kpi-value">{groups.length}</div><div className="muted small">{byLevel}</div></div>
            <div className="card"><div className="kpi-label">Estudiantes</div><div className="kpi-value">{students}</div><div className="muted small">Curso {year.name}</div></div>
          </div>

          <div className="row">
            <section className="card grow" aria-labelledby="teachers-h">
              <div className="section-head">
                <h2 id="teachers-h">Profesores</h2>
                <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>+ Dar de alta docente</button>
              </div>
              <TeachersTable teachers={teachers} selectedId={selectedId} onSelect={setSelectedId} />
            </section>

            {selected && (
              <aside className="card side" aria-label={`Ficha de ${selected.fullName}`}>
                <div>
                  <h2>{selected.fullName}</h2>
                  <div className="muted small">{selected.groups.reduce((a, g) => a + g.studentCount, 0)} estudiantes en {selected.groups.length} grupos</div>
                </div>
                {selected.groups.map((g) => (
                  <Link key={g.id} to={`/profesor/${g.id}?como=${selected.id}`} className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', textDecoration: 'none', color: 'inherit', padding: 12, background: 'var(--surface2)' }}>
                    <GroupChip level={g.level} number={g.number} />
                    <span style={{ flex: 1 }}>
                      <strong style={{ display: 'block' }}>{g.name}</strong>
                      <span className="muted small">{g.studentCount} estudiantes · Creado el {formatDate(g.createdAt)}</span>
                    </span>
                    <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Ver →</span>
                  </Link>
                ))}
                <Link className="btn btn-primary" style={{ textAlign: 'center', textDecoration: 'none' }} to={`/profesor?como=${selected.id}`}>Ver su panel completo</Link>
                <p className="muted small">Desde Administración ves exactamente lo mismo que el o la docente.</p>
                <AccountActions person={selected} onChanged={load} kind="teacher" />
              </aside>
            )}
          </div>

          <AllGroupsTable yearName={year.name} groups={groups} selectedTeacherId={selectedId} onChangeTeacher={(id) => setChanging(groups.find((g) => g.id === id) ?? null)} />
        </>
      )}
      {creating && <CreateTeacherDialog onClose={() => setCreating(false)} onCreated={load} />}
      {changing && <ChangeTeacherDialog group={changing} onClose={() => setChanging(null)} onChanged={load} />}
    </AppShell>
  );
}
