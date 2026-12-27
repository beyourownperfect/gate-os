// The status of a past question, and a small menu to change it.
import { useEffect, useRef, useState } from 'react';
import type { Judged, Result } from '../domain/log';
import { PAPERS } from '../domain/officialAnswer';
import { useStudy } from '../useStudy';

type Status = Judged['status'];
export const STATUS: Array<[Status, string, string]> = [['none', '', 'Not done'], ['ok', '✓', 'Solved'], ['again', '?', 'Not sure'], ['gap', '✗', 'Mistake']];
export const statusName = (r: Result | undefined) => STATUS.find(([s]) => s === (r ?? 'none'))![2];
export const StatusDot = ({ status }: { status: Status }) => <b className={`status ${status}`} aria-hidden="true">{STATUS.find(([s]) => s === status)![1]}</b>;

// `page` is where the question opens. If that is a topic, its session gets the same status.
interface Props { number: string; name: string; page: string; result?: Result }

export function StatusMenu({ number, name, page, result }: Props) {
  const { record } = useStudy();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null), now = result ?? 'none';
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('focusin', away); };
  }, [open]);
  const close = () => { setOpen(false); box.current?.querySelector('button')?.focus(); };
  const set = async (status: Status) => {
    const [, topic, , step] = page.match(/^#\/topic\/([^/]+)\/(question)\/(.+)$/) ?? [];
    if (status === now || (await record({ kind: 'status', status, topic: topic ?? PAPERS, step: step ?? number, question: number, attempt: crypto.randomUUID() }))) close();
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const items = [...box.current!.querySelectorAll<HTMLElement>('[role=menuitemradio]')];
    items[(items.indexOf(document.activeElement as HTMLElement) + step + items.length) % items.length].focus();
  };
  return (
    <span className="status-menu" ref={box} onKeyDown={onKey}>
      <button aria-haspopup="menu" aria-expanded={open} aria-label={`${name}: ${statusName(result)}. Change it`} title={`${statusName(result)}. Click to change`} onClick={() => setOpen(!open)}><StatusDot status={now} /></button>
      {open && (
        <span role="menu" aria-label={`Status of ${name}`}>
          {STATUS.map(([status, , label]) => (
            <button key={status} role="menuitemradio" aria-checked={status === now} onClick={() => void set(status)}><StatusDot status={status} />{label}</button>
          ))}
        </span>
      )}
    </span>
  );
}
