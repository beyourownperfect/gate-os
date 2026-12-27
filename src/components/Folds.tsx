// Headers that open and close. What you open or close stays that way, also after you leave the page.
import { useState, type ReactNode } from 'react';

const KEY = 'gateos-folds';
function readAll(): Record<string, boolean> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, boolean>; } catch { return {}; }
}

export interface Folds {
  isOpen: (id: string) => boolean;
  set: (ids: string[], open: boolean) => void;
}

// `page` keeps the names of two pages apart. `openAtFirst` decides for a header that you have not touched yet.
export function useFolds(page: string, openAtFirst: (id: string) => boolean): Folds {
  const [mine, setMine] = useState(readAll);
  return {
    isOpen: (id) => mine[`${page}/${id}`] ?? openAtFirst(id),
    set: (ids, open) => setMine(() => {
      const all = { ...readAll(), ...Object.fromEntries(ids.map((id) => [`${page}/${id}`, open])) };
      try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* it lasts for this visit */ }
      return all;
    }),
  };
}

interface Props { id: string; folds: Folds; title: ReactNode; side?: ReactNode; look?: 'bar' | 'row' | 'strip'; name?: string; children: ReactNode }

// 'bar' is the dark header of a block. 'row' is a light one inside it, with the arrow on the left. 'strip' is a grey header inside a block.
export function Fold({ id, folds, title, side, look = 'bar', name, children }: Props) {
  const open = folds.isOpen(id);
  return (
    <details id={name} className={`fold-${look}`} open={open} onToggle={(e) => { if (e.target === e.currentTarget && e.currentTarget.open !== open) folds.set([id], e.currentTarget.open); }}>
      <summary>{title}{side}</summary>
      {look === 'row' ? <div className="fold-in">{children}</div> : children}
    </details>
  );
}

export function FoldAll({ ids, folds, what, close = `Close all ${what}` }: { ids: string[]; folds: Folds; what: string; close?: string }) {
  const all = ids.every(folds.isOpen);
  return ids.length > 1 && <button className="btn small" onClick={() => folds.set(ids, !all)}>{all ? close : `Open all ${what}`}</button>;
}
