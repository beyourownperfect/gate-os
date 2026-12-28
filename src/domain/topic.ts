// The shape of a topic file (public/topics/<name>/topic.json).
// Topic files are made in the subject threads. The app only reads them, so this file is the agreement between the two.

export type OneOrMany<T> = T | T[];

export interface Figure { svg: string; cap?: string }

// A film: values that move between boxes, one frame at a time.
export interface FilmBox { id: string; name: string; x: number; y: number; disk?: number }
export interface FilmFrame {
  v: Record<string, string[]>; // what each box holds
  w: string; // what is happening, in words
  go?: [from: string, to: string, label?: string];
  bad?: string[];
  off?: string[];
  i?: number; // the operation of `ops` that runs in this frame
}
export interface Film {
  name: string;
  boxes: FilmBox[];
  frames: FilmFrame[];
  ops?: Array<{ t: number; s: string }>;
  w?: number;
  h?: number;
  lines?: number;
}

export interface ScheduleExample {
  name: string;
  ops: string; // for example "r1(x) w2(x) c1"
  rec?: unknown; // present: judge aborts (recoverable, cascadeless, strict) instead of conflicts
  goal?: string;
  want?: { orders: number[][]; view: number[][]; rec: boolean[] }; // worked out separately in Python, used by the tests
}

// A grid of memory cells you can touch.
export interface CellGrid {
  rows: number; cols: number; base: number; size: number;
  r0: number; c0: number; // the first index of a row and of a column
  tri: boolean; one: boolean;
  val: 'seq' | 'ten' | null;
  sel: [number, number];
  order: 'row' | 'col' | null;
}

// One line of linked-list code, and the list after it.
export interface TraceFrame {
  t: string; w: string;
  v: Array<string | number>;
  n: number[]; // where each node points, -1 for NULL
  p: Record<string, number>; // the named pointers
  live: boolean[];
  say: string;
}

export interface PictureFields {
  fig?: Figure[];
  film?: Film[];
  sched?: ScheduleExample[];
  swap?: ScheduleExample[];
  vs?: ScheduleExample[];
  grid?: CellGrid;
  trace?: TraceFrame[];
}

interface StepBase extends PictureFields {
  id: string; // permanent: answers are saved under it
  q: string;
  group: string;
}

// Explain an idea out loud, then compare with the note.
export interface SayStep extends StepBase {
  k: 'say';
  pts: string[];
  text: string[];
  img: string[];
  cap?: Record<string, string>;
  code?: string;
  tag: 'yours' | 'drafted' | 'part';
  fix?: OneOrMany<string> | null;
}

// A small question from the person's own notes, with a number as the answer.
export interface NumStep extends StepBase {
  k: 'num';
  img: string;
  wimg: string;
  ans: number;
  work: string[];
  needs: string[];
}

export interface Variation { q: string; opts?: string[]; a?: number; ans?: number; why: string }

// A past GATE question.
export interface PastQuestionStep extends StepBase {
  k: 'pyq';
  img?: string | null;
  ask?: Array<string | [string]>; // the question as text; a list holds one line of code
  opts?: string[];
  a?: OneOrMany<number>;
  ans?: number;
  accept?: Array<[number, number]>; // when the official key is a range: every number inside it is right too
  needs: string[]; // the ideas it depends on, always earlier in the path
  url: string;
  see: string;
  steps: string[];
  work: Array<[string, string]>;
  fast: [string, string, string];
  ways: Array<[string, string[]]>;
  why: Array<string | null> | Array<[number, string]>;
  watch?: string | null;
  rule: string;
  talk?: string | null;
  change: Variation;
  keep: string;
}

// The official key can be a range, such as 86.5 to 89.5.
export const rightNumber = (s: Pick<PastQuestionStep, 'ans' | 'accept'>, n: number | undefined): boolean =>
  n !== undefined && (n === s.ans || Boolean(s.accept?.some(([low, high]) => n >= low && n <= high)));

export type Step = SayStep | NumStep | PastQuestionStep;

export interface ShortAnswer { ref: string; ans: string; why: string; url: string }

export interface Topic {
  format: string;
  key: string;
  short: string;
  subject: string;
  topic: string;
  noteLead?: string;
  matters?: {
    lead: string;
    counts: Array<[string, number, number]>;
    kept: Array<[string, string]>;
    archiveNote: string;
    archive: Array<{ q: string; why: string; img: string[]; text: string[] }>;
    more: ShortAnswer[];
  };
  steps: Step[];
}

// One line of public/topics/index.json.
export interface TopicEntry {
  id: string; // the folder name, permanent
  name: string;
  subject: string;
  lines: string[]; // the syllabus lines it covers
  version: number;
  added: string;
  updated: string;
  change: string; // one line on what changed last
  explain: number; // how many steps to explain, and how many to solve
  solve: number;
}

export const asList = <T,>(x: OneOrMany<T> | null | undefined): T[] =>
  x == null ? [] : Array.isArray(x) ? x : [x];

export const LETTERS = 'ABCD';
export const letters = (picked: OneOrMany<number> | undefined): string =>
  asList(picked).map((i) => LETTERS[i]).join(', ');

// The right answer as a person would write it.
export function answerText(step: Step): string {
  if (step.k === 'say') return '';
  if (step.k === 'num') return String(step.ans);
  return step.opts ? letters(step.a) : String(step.ans);
}

// A past question can be in several topics. Its number on GATE Overflow is the same everywhere.
export const questionNumber = (url: string): string => url.match(/gateoverflow\.in\/(\d+)/)?.[1] ?? url;
export const questionOf = (step: Step): string | undefined =>
  step.k === 'pyq' ? questionNumber(step.url) : undefined;
