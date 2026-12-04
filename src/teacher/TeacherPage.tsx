import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { listGroups, type Group } from '../data/groups';
import { listStudents, type Person } from '../data/people';
import { listResultsOfStudents, listUnlocks } from '../data/practice';
import { currentLesson, lessonProgress } from '../practice/progress';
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
  const [lessons, setLessons] = useState<Record<string, number>>({});
  const [viewedName, setViewedName] = useState('');
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState(false);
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
      const list = await listStudents(active.id);
      setStudents(list);
      const ids = list.map((s) => s.id);
      if (ids.length === 0) return setLessons({});
      const [results, unlocks] = await Promise.all([listResultsOfStudents(ids), listUnlocks(ids)]);
      setLessons(Object.fromEntries(ids.map((id) => [id, currentLesson(lessonProgress(results.filter((r) => r.studentId === id), unlocks[id] ?? 1))])));
    } catch (e) {
      setError(toSpanishError(e));
    }
  }, [active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { void loadStudents(); }, [loadStudents]);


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
            {!como && <p style={{ marginTop: 16 }}><Link to="/profesor/textos">Mis textos</Link></p>}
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
                  <div className="row" style={{ gap: 8 }}>
                    <Link className="btn" to={`/profesor/grupo/${active.id}/nota`}>Configuración de la nota</Link>
                    <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>+ Añadir alumno</button>
                  </div>
                </div>
                <div className="card"><StudentsTable students={students} lessons={lessons} onChanged={refresh} /></div>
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
      {adding && active && <AddStudentDialog groupId={active.id} onClose={() => setAdding(false)} onCreated={refresh} />}
    </AppShell>
  );
}
