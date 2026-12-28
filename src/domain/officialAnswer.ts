// A past question with only its official answer (public/questions/list.json, made by tools/cut_questions.py).
// Its picture is public/questions/<number>.webp. The number is the question's number on GATE Overflow.
import { letters } from './topic';

export type Key =
  | { kind: 'one' | 'many'; a: number[] } // one option, or every correct option
  | { kind: 'number'; ranges: Array<[number, number]> } // any number inside one of these, ends included
  | { kind: 'all' }; // everyone got the marks

export type OfficialQuestion = Key & { ref: string; w: number; h: number };

// In the log, these answers have a topic of their own, and the question's number is the step.
export const PAPERS = 'papers';

export function isRight(key: Key, answer: number | number[]): boolean {
  if (key.kind === 'all') return true;
  if (key.kind === 'number') return typeof answer === 'number' && key.ranges.some(([from, to]) => answer >= from && answer <= to);
  return Array.isArray(answer) && [...answer].sort().join() === [...key.a].sort().join();
}

export function keyText(key: Key): string {
  if (key.kind === 'all') return 'any answer, because everyone got the marks';
  if (key.kind === 'number') return key.ranges.map(([from, to]) => (from === to ? String(from) : `${from} to ${to}`)).join(', or ');
  return letters(key.a);
}
