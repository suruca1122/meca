import { groupCode, type Level } from '../lib/format';

export default function GroupChip({ level, number }: { level: Level; number: number }) {
  return <span className={`chip chip-${level}`}>{groupCode(level, number)}</span>;
}
