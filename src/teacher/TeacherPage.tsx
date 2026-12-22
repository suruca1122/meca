import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { listGroups, type Group } from '../data/groups';
import { getActiveYear } from '../data/years';
import { groupCode } from '../lib/format';
import { toSpanishError } from '../lib/errors';
import { supabase } from '../lib/supabase';
import AppShell from '../ui/AppShell';
import AddStudentDialog from './AddStudentDialog';
import CreateGroupDialog from './CreateGroupDialog';
import GroupHeader from './GroupHeader';
import MyGroupsNav from './MyGroupsNav';
import GroupNav from './GroupNav';
import GroupOverview from './GroupOverview';

export default function TeacherPage() {
  const { profile } = useAuth();
  const { groupId } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const como = profile?.role === 'admin' ? search.get('como') : null;
  const teacherId = como ?? profile?.id ?? '';
  const suffix = como ? `?como=${como}` : '';

  const [groups, setGroups] = useState<Group[] | null>(null);
  const [version, setVersion] = useState(0);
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

  const refresh = () => { void loadGroups(); setVersion((v) => v + 1); };

  return (
    <AppShell>
      {como && <p className="banner">Estás viendo el panel de {viewedName || 'este docente'} desde Administración.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {groups === null ? (
        <p className="loading">Cargando…</p>
      ) : (
        <div className="row">
          <aside className="card" style={{ flex: '0 1 260px' }}>
            <MyGroupsNav groups={groups} activeId={active?.id} linkSuffix={suffix} onCreate={() => setCreating(true)} />
            {active && <div style={{ marginTop: 16 }}><GroupNav groupId={active.id} suffix={suffix} showTexts={!como} /></div>}
            {!active && !como && <p style={{ marginTop: 16 }}><Link to="/profesor/textos">Mis textos</Link></p>}
            {!como && profile?.role === 'teacher' && <p style={{ marginTop: 16 }}><Link to="/profesor/competiciones">Competiciones</Link></p>}
          </aside>
          <section className="grow stack" style={{ gap: 20 }}>
            {notice && <p className="ok" role="status">{notice}</p>}
            {groups.length === 0 ? (
              <div className="card"><p>Todavía no tienes grupos. Crea el primero para dar de alta a tu alumnado.</p></div>
            ) : !active ? (
              <div className="card"><p>Ese grupo no existe o no es tuyo.</p></div>
            ) : (
              <>
                <GroupHeader group={active} showCount={false} />
                <GroupOverview key={`${active.id}:${version}`} group={active} onAdd={() => setAdding(true)} />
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
