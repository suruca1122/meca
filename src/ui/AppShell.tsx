import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthProvider';
import ThemeSwitcher from '../theme/ThemeSwitcher';
import Brand, { BRAND_SUBTITLE } from './Brand';

const TAGS = { admin: 'Administrador', teacher: 'Profesor', student: undefined } as const;

export default function AppShell({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  return (
    <div className="shell">
      <header className="shell-header">
        <Brand tag={profile ? TAGS[profile.role] : undefined} />
        <div className="shell-actions">
          {profile && <span className="muted">{profile.fullName}</span>}
          <ThemeSwitcher />
          {profile && <button type="button" className="btn" onClick={() => signOut()}>Salir</button>}
        </div>
      </header>
      <main className="shell-main">{children}</main>
      <footer className="shell-footer"><strong>Meca-Rey</strong> · {BRAND_SUBTITLE}</footer>
    </div>
  );
}
