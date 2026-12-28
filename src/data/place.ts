// Remembers the exact place in each session, down to an answer that is half done.
// This is only a bookmark. Losing it loses no answer, so it lives in localStorage and not in the backup.

export interface Draft {
  attempt: string; // see LogEntry.attempt
  started: number;
  open?: boolean; // the note is open
  cannot?: boolean; // "I can't explain this yet"
  said?: number[]; // the points that were said
  picked?: number[]; // options picked so far
  value?: number; // a number answer
  sure?: boolean;
  hints?: number;
  helped?: boolean;
  idea?: number; // "I haven't learned this yet": which idea is shown
  closed?: boolean;
  reasoned?: boolean; // said why, after a right answer
  shown?: number; // solution steps shown
  variation?: number;
  brokeAt?: string;
  why?: string;
}

export interface Place { step: string; gapsOnly: boolean; draft: Draft }

const key = (topic: string) => `gateos-place-${topic}`;
export const END = 'end';

export const newDraft = (): Draft => ({ attempt: crypto.randomUUID(), started: Date.now() });

export function readPlace(topic: string): Place | null {
  try {
    const p = JSON.parse(localStorage.getItem(key(topic)) ?? 'null');
    return p && typeof p.step === 'string' && p.draft?.attempt ? p : null;
  } catch {
    return null;
  }
}

export function savePlace(topic: string, place: Place): void {
  try {
    localStorage.setItem(key(topic), JSON.stringify(place));
  } catch {
    // A full or blocked localStorage only loses the bookmark.
  }
}
