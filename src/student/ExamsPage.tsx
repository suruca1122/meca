import { useEffect, useState } from 'react';
import { toSpanishError } from '../lib/errors';
import AppShell from '../ui/AppShell';
import { loadStudentContext, type StudentContext } from './context';
import ExamsCard from './ExamsCard';
import StudentNav from './StudentNav';

/** «Exámenes» del menú del alumno: disponibles ahora, próximos y hechos. */
export default function ExamsPage({ load = loadStudentContext }: { load?: () => Promise<StudentContext> }) {
  const [ctx, setCtx] = useState<StudentContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { load().then(setCtx).catch((e) => setError(toSpanishError(e))); }, [load]);
  return (
    <AppShell>
      <StudentNav />
      {error && <p role="alert" className="error">{error}</p>}
      {!ctx ? (!error && <p className="muted">Cargando…</p>) : <ExamsCard exams={ctx.exams} heading="h1" />}
    </AppShell>
  );
}
