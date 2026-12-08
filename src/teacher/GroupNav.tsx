import { NavLink } from 'react-router';

/** Secciones del grupo, bajo «Mis grupos» (boceto 3). */
export default function GroupNav({ groupId, suffix = '', showTexts = true }: { groupId: string; suffix?: string; showTexts?: boolean }) {
  const links: [string, string][] = [
    [`/profesor/grupo/${groupId}/en-clase${suffix}`, 'En clase ahora'],
    [`/profesor/${groupId}${suffix}`, 'Estudiantes y progreso'],
    [`/profesor/grupo/${groupId}/nota${suffix}#examenes`, 'Exámenes'],
    [`/profesor/grupo/${groupId}/nota${suffix}`, 'Configuración de la nota'],
    [`/profesor/grupo/${groupId}/objetivos${suffix}`, 'Objetivos y premios'],
    [`/profesor/grupo/${groupId}/ajustes${suffix}`, 'Ajustes del grupo'],
  ];
  if (showTexts) links.push(['/profesor/textos', 'Textos propios']);
  return (
    <nav aria-label="Grupo" className="stack group-nav" style={{ gap: 4 }}>
      <h2 className="small muted">Grupo</h2>
      {links.map(([to, label]) => <NavLink key={label} to={to} end>{label}</NavLink>)}
    </nav>
  );
}
