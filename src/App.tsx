import AdminPage from './admin/AdminPage';
import ExamPage from './student/ExamPage';
import GradeDefaultsPage from './admin/GradeDefaultsPage';
import CompetitionPage from './admin/CompetitionPage';
import CompetitionsPage from './admin/CompetitionsPage';
import ScreenPage from './competition/ScreenPage';
import StudentCompetitionPage from './student/CompetitionPage';
import LivePage from './teacher/LivePage';
import StudentPage from './teacher/StudentPage';
import TeacherPage from './teacher/TeacherPage';
import AvatarPage from './student/AvatarPage';
import GamesPage from './student/GamesPage';
import GamePage from './student/GamePage';
import TrophiesPage from './student/TrophiesPage';
import ExamsPage from './student/ExamsPage';
import StudentHome from './student/StudentHome';
import PracticePage from './student/PracticePage';
import TextsPage from './teacher/TextsPage';
import ExamResultsPage from './teacher/ExamResultsPage';
import GoalsPage from './teacher/GoalsPage';
import GroupSettingsPage from './teacher/GroupSettingsPage';
import GradeConfigPage from './teacher/GradeConfigPage';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { LiveProvider } from './live/LiveProvider';
import Home from './auth/Home';
import LoginPage from './auth/LoginPage';
import RequireRole from './auth/RequireRole';
import { supabase } from './lib/supabase';
import { ThemeProvider } from './theme/ThemeProvider';
import type { ThemeId } from './theme/themes';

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
          {/* Solo actúa con la sesión de un alumno: envía su estado mientras el profesor mira «En clase ahora». */}
          <LiveProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/entrar" element={<LoginPage />} />
            <Route path="/pantalla/:code" element={<ScreenPage />} />
            <Route path="/admin" element={<RequireRole roles={['admin']}><AdminPage /></RequireRole>} />
            <Route path="/admin/competiciones" element={<RequireRole roles={['admin']}><CompetitionsPage /></RequireRole>} />
            <Route path="/admin/competiciones/:id" element={<RequireRole roles={['admin']}><CompetitionPage /></RequireRole>} />
            <Route path="/admin/nota" element={<RequireRole roles={['admin']}><GradeDefaultsPage /></RequireRole>} />
            <Route path="/profesor/competiciones" element={<RequireRole roles={['teacher']}><CompetitionsPage /></RequireRole>} />
            <Route path="/profesor/competiciones/:id" element={<RequireRole roles={['teacher']}><CompetitionPage /></RequireRole>} />
            <Route path="/profesor/textos" element={<RequireRole roles={['teacher', 'admin']}><TextsPage /></RequireRole>} />
            <Route path="/profesor/grupo/:groupId/en-clase" element={<RequireRole roles={['teacher', 'admin']}><LivePage /></RequireRole>} />
            <Route path="/profesor/grupo/:groupId/objetivos" element={<RequireRole roles={['teacher', 'admin']}><GoalsPage /></RequireRole>} />
            <Route path="/profesor/grupo/:groupId/ajustes" element={<RequireRole roles={['teacher', 'admin']}><GroupSettingsPage /></RequireRole>} />
            <Route path="/profesor/grupo/:groupId/nota" element={<RequireRole roles={['teacher', 'admin']}><GradeConfigPage /></RequireRole>} />
            <Route path="/profesor/alumno/:studentId" element={<RequireRole roles={['teacher', 'admin']}><StudentPage /></RequireRole>} />
            <Route path="/profesor/examen/:examId" element={<RequireRole roles={['teacher', 'admin']}><ExamResultsPage /></RequireRole>} />
            <Route path="/profesor/:groupId?" element={<RequireRole roles={['teacher', 'admin']}><TeacherPage /></RequireRole>} />
            <Route path="/alumno/competicion/:roundId" element={<RequireRole roles={['student']}><StudentCompetitionPage /></RequireRole>} />
            <Route path="/alumno/examen/:examId" element={<RequireRole roles={['student']}><ExamPage /></RequireRole>} />
            <Route path="/alumno/juegos" element={<RequireRole roles={['student']}><GamesPage /></RequireRole>} />
            <Route path="/alumno/juegos/:game" element={<RequireRole roles={['student']}><GamePage /></RequireRole>} />
            <Route path="/alumno/examenes" element={<RequireRole roles={['student']}><ExamsPage /></RequireRole>} />
            <Route path="/alumno/trofeos" element={<RequireRole roles={['student']}><TrophiesPage /></RequireRole>} />
            <Route path="/alumno/avatar" element={<RequireRole roles={['student']}><AvatarPage /></RequireRole>} />
            <Route path="/alumno" element={<RequireRole roles={['student']}><StudentHome /></RequireRole>} />
            <Route path="/alumno/leccion/:lesson/:exercise" element={<RequireRole roles={['student']}><PracticePage mode="lesson" /></RequireRole>} />
            <Route path="/alumno/texto/:textId" element={<RequireRole roles={['student']}><PracticePage mode="text" /></RequireRole>} />
            <Route path="/alumno/refuerzo" element={<RequireRole roles={['student']}><PracticePage mode="reinforcement" /></RequireRole>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </LiveProvider>
        </BrowserRouter>
      </Themed>
    </AuthProvider>
  );
}
