// Highlights in the notes: what one is, when it comes back, and where it belongs after a note was edited.
// They are worked out from the study log, like everything else. No page code here.

import type { LogEntry } from './log';
import type { Step } from './topic';

export type Range = [from: number, to: number];

// One highlighted paragraph. Its text is kept as it was when it was marked, so an edited note never loses a highlight.
export interface Mark {
  topic: string;
  step: string;
  text: string;
  ranges: Range[];
  remembered: number; // times in a row
  due: number; // the day it comes back
}

// Days are counted in local time, so "today" changes at your midnight.
export function dayOf(time: Date): number {
  return Math.floor((time.getTime() - time.getTimezoneOffset() * 60_000) / 86_400_000);
}

// Move the two ends of a selection to whole words. Nothing but spaces gives null.
export function snap(text: string, from: number, to: number): Range | null {
  let a = from, b = to;
  while (a < b && /\s/.test(text[a])) a++;
  while (b > a && /\s/.test(text[b - 1])) b--;
  if (a >= b) return null;
  const word = /[\p{L}\p{N}_]/u;
  while (a > 0 && word.test(text[a]) && word.test(text[a - 1])) a--;
  while (b < text.length && word.test(text[b]) && word.test(text[b - 1])) b++;
  return [a, b];
}

// Highlights that touch become one.
function join(ranges: Range[]): Range[] {
  const out: Range[] = [];
  for (const [from, to] of [...ranges].sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else out.push([from, to]);
  }
  return out;
}

const WAIT = [2, 7, 21]; // days until it comes back, after remembering it once, twice, and more

// Read the log from start to end and work out every highlight as it stands now.
export function marksOf(log: LogEntry[]): Mark[] {
  const marks = new Map<string, Mark>();
  for (const e of log) {
    if (e.kind !== 'mark' && e.kind !== 'unmark' && e.kind !== 'remembered' && e.kind !== 'notYet') continue;
    const key = JSON.stringify([e.topic, e.step, e.text]), old = marks.get(key), today = dayOf(new Date(e.at));
    if (e.kind === 'mark') {
      // A new highlight in a paragraph makes the whole paragraph due today again.
      marks.set(key, { topic: e.topic, step: e.step, text: e.text, ranges: join([...(old?.ranges ?? []), [e.from, e.to]]), remembered: 0, due: today });
    } else if (!old) {
      continue;
    } else if (e.kind === 'unmark') {
      const ranges = old.ranges.filter(([from]) => from !== e.from);
      if (ranges.length) marks.set(key, { ...old, ranges });
      else marks.delete(key);
    } else if (e.kind === 'remembered') {
      marks.set(key, { ...old, remembered: old.remembered + 1, due: today + WAIT[Math.min(old.remembered, WAIT.length - 1)] });
    } else {
      marks.set(key, { ...old, remembered: 0, due: today });
    }
  }
  return [...marks.values()];
}

export interface Placed { paragraph: number; from: number; to: number; mark: Mark; start: number }

// Where do the highlights of one step belong in its paragraphs now?
// The same paragraph: the same place. Otherwise look for the marked words, first where the words around them fit best.
export function placeMarks(marks: Mark[], paragraphs: string[]): { at: Placed[]; lost: Mark[] } {
  const at: Placed[] = [], lost: Mark[] = [];
  for (const mark of marks) {
    const same = paragraphs.flatMap((text, i) => (text === mark.text ? [i] : []));
    if (same.length) {
      for (const paragraph of same) for (const [from, to] of mark.ranges) at.push({ paragraph, from, to, mark, start: from });
      continue;
    }
    let found = 0;
    for (const [from, to] of mark.ranges) {
      const best = bestFit(mark.text, from, to, paragraphs);
      if (best) { found++; at.push({ ...best, mark, start: from }); }
    }
    if (found < mark.ranges.length) lost.push(mark);
  }
  return { at, lost };
}

const AROUND = 40; // how many letters on each side are compared

function bestFit(text: string, from: number, to: number, paragraphs: string[]) {
  const words = text.slice(from, to);
  // How many letters before and after the words are still the same?
  const fit = (other: string, k: number) => {
    let before = 0, after = 0;
    while (before < AROUND && before < from && before < k && other[k - before - 1] === text[from - before - 1]) before++;
    while (after < AROUND && to + after < text.length && other[k + words.length + after] === text[to + after]) after++;
    return before + after;
  };
  let best: { paragraph: number; from: number; to: number } | null = null, score = -1;
  paragraphs.forEach((other, paragraph) => {
    for (let k = other.indexOf(words); k >= 0; k = other.indexOf(words, k + 1)) {
      if (fit(other, k) > score) { score = fit(other, k); best = { paragraph, from: k, to: k + words.length }; }
    }
  });
  // One short word can turn up anywhere, so it also needs some of the old words around it.
  return words.length >= 12 || score >= 4 ? (best as { paragraph: number; from: number; to: number } | null) : null;
}

export const WHY_IT_WORKS = 'Why it works:', WHEN_NOT = 'When not to use it:', TESTS = 'What it really tests:';

// Every paragraph of a step that can be highlighted, as the screens show it. Used to tell whether a note has changed.
export function paragraphsOf(s: Step): string[] {
  if (s.k === 'say') return [...s.pts, ...s.text, ...(s.code ? [s.code] : [])];
  if (s.k === 'num') return s.work;
  const why = (s.why as Array<string | null | [number, string]>).flatMap((w) => (w === null ? [] : [typeof w === 'string' ? w : w[1]]));
  return [
    `${TESTS} ${s.see}`, ...s.steps, ...s.work.flat(), s.fast[0], `${WHY_IT_WORKS} ${s.fast[1]}`, `${WHEN_NOT} ${s.fast[2]}`,
    ...why, ...(s.watch ? [s.watch] : []), ...s.ways.flatMap(([, lines]) => lines), s.rule, ...(s.talk ? [s.talk] : []), s.keep,
  ];
}
