import { Link } from 'react-router';
import type { Group } from '../data/groups';
import { formatDate, groupCode } from '../lib/format';

type Props = { groups: Group[]; activeId?: string; linkSuffix: string; onCreate: () => void };

export default function MyGroupsNav({ groups, activeId, linkSuffix, onCreate }: Props) {
  return (
    <nav aria-label="Mis grupos" className="groups-nav">
      <div className="nav-title">Mis grupos</div>
      {groups.map((g) => (
        <Link key={g.id} to={`/profesor/${g.id}${linkSuffix}`} aria-current={g.id === activeId ? 'page' : undefined} className="nav-group">
          <strong>{groupCode(g.level, g.number)}</strong>
          <span>{g.name}</span>
          <span className="nav-date">Creado el {formatDate(g.createdAt)}</span>
        </Link>
      ))}
      <button type="button" className="btn-link" onClick={onCreate}>+ Crear grupo</button>
    </nav>
  );
}
