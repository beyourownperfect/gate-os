import type { Result } from '../../domain/log';
import type { Step } from '../../domain/topic';

const WORD: Record<Result, string> = { ok: 'Got it', gap: 'Gap', again: 'Check again' };

interface Props { steps: Step[]; results: Record<string, Result>; current?: string; onPick: (id: string) => void }

export function SessionPath({ steps, results, current, onPick }: Props) {
  const groups = [...new Set(steps.map((s) => s.group))], here = steps.find((s) => s.id === current)?.group;
  return (
    <aside aria-label="Path through the topic">
      <div className="bar" aria-hidden="true">{steps.map((s) => <i key={s.id} className={`${results[s.id] ?? ''} ${s.id === current ? 'here' : ''}`} />)}</div>
      {groups.map((g) => {
        const mine = steps.filter((s) => s.group === g);
        return (
          <details key={`${g}-${here === g}`} open={!here || here === g}>
            <summary>{g}<span>{mine.filter((s) => results[s.id] === 'ok').length} of {mine.length}</span></summary>
            {mine.map((s) => (
              <button key={s.id} className={`${s.k} ${results[s.id] ?? ''}`} aria-current={s.id === current ? 'step' : undefined} onClick={() => onPick(s.id)}>
                <i /><span>{s.q}{results[s.id] && <small>{WORD[results[s.id]]}</small>}</span>
              </button>
            ))}
          </details>
        );
      })}
    </aside>
  );
}
