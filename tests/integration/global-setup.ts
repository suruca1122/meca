import { execSync } from 'node:child_process';
import { localEnv } from './env';

// Deja la base de datos local vacía antes de cada ejecución (solo en local).
export default function setup() {
  const { DB_URL } = localEnv();
  if (!/127\.0\.0\.1|localhost/.test(DB_URL)) throw new Error('Las pruebas de integración solo se ejecutan en local');
  execSync(
    `psql "${DB_URL}" -q -c "truncate public.audit_log, public.enrollments, public.evaluations, public.groups, public.group_counters, public.school_years, public.profiles cascade; delete from auth.users;"`,
    { stdio: 'inherit' },
  );
}
