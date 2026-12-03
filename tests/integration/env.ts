import { execSync } from 'node:child_process';

type LocalEnv = { API_URL: string; DB_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string };

let cached: LocalEnv | null = null;

export function localEnv(): LocalEnv {
  if (!cached) {
    const out = execSync('npx supabase status -o json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    cached = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)) as LocalEnv;
  }
  return cached;
}
