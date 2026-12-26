import type { Subject } from '../types/models';
import { shortSubjectName } from '../domain/subjects';
import { Chip } from './ui/Chip';

interface SubjectChipRowProps {
  subjects: Subject[];
  selectedId: string;
  onSelect: (id: string) => void;
  includeAll?: boolean;
  counts?: Record<string, number>;
  totalCount?: number;
  ariaLabel?: string;
}

export function SubjectChipRow({
  subjects,
  selectedId,
  onSelect,
  includeAll = true,
  counts,
  totalCount,
  ariaLabel = 'Filter by subject',
}: SubjectChipRowProps) {
  return (
    <div className="chip-row subject-chip-row" role="group" aria-label={ariaLabel}>
      {includeAll && (
        <Chip
          selected={selectedId === ''}
          onClick={() => onSelect('')}
          title="All subjects"
          aria-label="All subjects"
        >
          All{typeof totalCount === 'number' ? <small>{totalCount}</small> : null}
        </Chip>
      )}
      {subjects.map((subject) => (
        <Chip
          key={subject.id}
          selected={selectedId === subject.id}
          onClick={() => onSelect(subject.id)}
          title={subject.name}
          aria-label={subject.name}
        >
          {shortSubjectName(subject.name)}
          {counts ? <small>{counts[subject.id] ?? 0}</small> : null}
        </Chip>
      ))}
    </div>
  );
}
