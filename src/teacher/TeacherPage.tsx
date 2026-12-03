import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { listGroups, type Group } from '../data/groups';
import { listStudents, takenUsernames, type Person } from '../data/people';
import { getActiveYear } from '../data/years';
import { groupCode } from '../lib/format';
import { toSpanishError } from '../lib/errors';
import { supabase } from '../lib/supabase';
import AppShell from '../ui/AppShell';
import AddStudentDialog from './AddStudentDialog';
import CreateGroupDialog from './CreateGroupDialog';
import GroupHeader from './GroupHeader';
import MyGroupsNav from './MyGroupsNav';
import StudentsTable from './StudentsTable';

export default function TeacherPage() {
  const { profile } = useAuth();
  const { groupId } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const como = profile?.role === 'admin' ? search.get('como') : null;
  const teacherId = como ?? profile?.id ?? '';
  const suffix = como ? `?como=${como}` : '';

  const [groups, setGroups] = useState<Group[] | null>(null);
  const [students, setStudents] = useState<Person[]>([]);
  const [viewedName, setViewedName] = useState('');
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState<Set<string> | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadGroups = useCallback(async () => {
    try {
      const year = await getActiveYear();
      setGroups(year ? await listGroups({ teacherId, schoolYearId: year.id }) : []);
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, [teacherId]);

  useEffect(() => { void loadGroups(); }, [loadGroups]);

  useEffect(() => {
    if (!como) return;
    supabase.from('profiles').select('full_name').eq('id', como).maybeSingle().then(({ data }) => setViewedName(data?.full_name ?? ''));
  }, [como]);

  const active = groups?.find((g) => g.id === groupId) ?? (groupId ? undefined : groups?.[0]);

  const loadStudents = useCallback(async () => {
    if (!active) return setStudents([]);
    try {
      setStudents(await listStudents(active.id));
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, [active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { void loadStudents(); }, [loadStudents]);

  async function openAdd() {
    setAdding(await takenUsernames('').catch(() => new Set<string>()));
  }

  const refresh = () => { void loadGroups(); void loadStudents(); };

  return (
    <AppShell>
      {como && <p className="banner">Estás viendo el panel de {viewedName || 'este profesor'} como administrador.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {groups === null ? (
        <p className="loading">Cargando…</p>
      ) : (
        <div className="row">
          <aside className="card" style={{ flex: '0 1 260px' }}>
            <MyGroupsNav groups={groups} activeId={active?.id} linkSuffix={suffix} onCreate={() => setCreating(true)} />
          </aside>
          <section className="grow stack" style={{ gap: 20 }}>
            {notice && <p className="ok" role="status">{notice}</p>}
            {groups.length === 0 ? (
              <div className="card"><p>Todavía no tienes grupos. Crea el primero para dar de alta a tus alumnos.</p></div>
            ) : !active ? (
              <div className="card"><p>Ese grupo no existe o no es tuyo.</p></div>
            ) : (
              <>
                <div className="section-head">
                  <GroupHeader group={active} />
                  <button type="button" className="btn btn-primary" onClick={openAdd}>+ Añadir alumno</button>
                </div>
                <div className="card"><StudentsTable students={students} onChanged={refresh} /></div>
              </>
            )}
          </section>
        </div>
      )}
      {creating && (
        <CreateGroupDialog
          teacherId={teacherId}
          onClose={() => setCreating(false)}
          onCreated={(g) => {
            setCreating(false);
            setNotice(`Se ha creado el grupo ${groupCode(g.level, g.number)}`);
            void loadGroups();
            navigate(`/profesor/${g.id}${suffix}`);
          }}
        />
      )}
      {adding && active && <AddStudentDialog groupId={active.id} taken={adding} onClose={() => setAdding(null)} onCreated={refresh} />}
    </AppShell>
  );
}
