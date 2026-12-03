import AdminPage from './admin/AdminPage';
import TeacherPage from './teacher/TeacherPage';
import StudentHome from './student/StudentHome';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider, homeFor, useAuth } from './auth/AuthProvider';
import LoginPage from './auth/LoginPage';
import RequireRole from './auth/RequireRole';
import { supabase } from './lib/supabase';
import { ThemeProvider } from './theme/ThemeProvider';
import type { ThemeId } from './theme/themes';

function Home() {
  const { session, profile, loading } = useAuth();
  if (loading) return <p className="loading">Cargando…</p>;
  if (!session || !profile) return <Navigate to="/entrar" replace />;
  return <Navigate to={homeFor(profile.role)} replace />;
}

function Themed({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const save = (theme: ThemeId) => {
    // Las consultas de Supabase solo se envían al esperarlas: hay que llamar a then().
    if (profile) supabase.rpc('set_my_theme', { theme }).then(({ error }) => error && console.warn('No se ha podido guardar el tema', error.message));
  };
  return <ThemeProvider initial={profile?.theme} onChange={save}>{children}</ThemeProvider>;
}

export default function App() {
  return (
    <AuthProvider>
      <Themed>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/entrar" element={<LoginPage />} />
            <Route path="/admin" element={<RequireRole roles={['admin']}><AdminPage /></RequireRole>} />
            <Route path="/profesor/:groupId?" element={<RequireRole roles={['teacher', 'admin']}><TeacherPage /></RequireRole>} />
            <Route path="/alumno" element={<RequireRole roles={['student']}><StudentHome /></RequireRole>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </Themed>
    </AuthProvider>
  );
}
