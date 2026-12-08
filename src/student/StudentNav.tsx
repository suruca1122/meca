import { NavLink } from 'react-router';

/** Secciones del alumno (boceto 1). */
export default function StudentNav() {
  return (
    <nav aria-label="Estudiante" className="student-nav">
      <NavLink to="/alumno" end>Inicio</NavLink>
      <NavLink to="/alumno/juegos">Juegos</NavLink>
      <NavLink to="/alumno/trofeos">Trofeos</NavLink>
      <NavLink to="/alumno/avatar">Avatar</NavLink>
      <NavLink to="/alumno/examenes">Exámenes</NavLink>
    </nav>
  );
}
