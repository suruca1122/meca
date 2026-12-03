import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { listGroups, type Group } from '../data/groups';
import { getActiveYear } from '../data/years';
import { groupCode } from '../lib/format';
import { toSpanishError } from '../lib/errors';
import AppShell from '../ui/AppShell';

export default function StudentHome() {
  const { profile } = useAuth();
  const [group, setGroup] = useState<Group | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const year = await getActiveYear();
      const groups = year ? await listGroups({ schoolYearId: year.id }) : [];
      setGroup(groups[0] ?? null);
    })().catch((e) => setError(toSpanishError(e)));
  }, []);

  return (
    <AppShell>
      <section className="card stack" style={{ gap: 12 }}>
        <h1>Hola, {profile?.fullName}</h1>
        {error && <p role="alert" className="error">{error}</p>}
        {group === undefined ? (
          <p className="muted">Cargando…</p>
        ) : group ? (
          <p className="muted">{`Grupo ${groupCode(group.level, group.number)} · ${group.name} · Profesor/a: ${group.teacherName}`}</p>
        ) : (
          <p className="muted">Todavía no estás en ningún grupo este curso. Habla con tu profesor.</p>
        )}
        <p>Las lecciones llegan muy pronto.</p>
      </section>
    </AppShell>
  );
}
