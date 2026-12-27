// The study log. Everything the app knows about you comes from this one list.
// An entry is only ever added, never changed or removed. A later entry can overrule an earlier one.

import type { Step } from './topic';

interface EntryBase {
  id: string;
  at: string; // time, ISO format
  topic: string;
  step: string;
  attempt: string; // one visit to one step; every entry made during that visit shares it
  question?: string; // the GATE Overflow number, for past questions
}

export interface Opened extends EntryBase { kind: 'opened' }

export interface NotLearned extends EntryBase { kind: 'notLearned' }

export interface Answered extends EntryBase {
  kind: 'answer';
  answer: number | number[] | null; // option numbers, a number, or the points that were said
  right: boolean;
  sure: boolean | null; // null where the app does not ask
  helped: boolean; // a hint, or the ideas were shown first
  seen: boolean; // the question had been opened before this visit
  seconds: number | null;
  mode: 'session' | 'gaps' | 'paper'; // 'paper': opened from its box on the first screen
}

export interface Cause extends EntryBase {
  kind: 'cause';
  brokeAt: string | null; // the idea that broke down
  why: string;
}

// The latest text wins. An empty text clears the doubt.
export interface Doubt extends EntryBase { kind: 'doubt'; text: string }

// You set the status of a past question yourself, on the paper or in the syllabus. 'none' takes it back to not done.
export interface Judged extends EntryBase { kind: 'status'; status: Result | 'none' }

// How well you understood a past question: a place in UNDERSTOOD.
export interface Understood extends EntryBase { kind: 'understood'; level: number }
export const UNDERSTOOD = ['Completely understood', 'Slightly confused', 'Still imperfect', 'What does this even mean?'];

// Highlights in the notes, see marks.ts. `text` is the whole paragraph, `from` and `to` are places in it.
export interface Marked extends EntryBase { kind: 'mark' | 'unmark'; text: string; from: number; to: number }
export interface Recalled extends EntryBase { kind: 'remembered' | 'notYet'; text: string }

export type LogEntry = Opened | NotLearned | Answered | Cause | Doubt | Judged | Understood | Marked | Recalled;

export type Result = 'ok' | 'again' | 'gap';

// 'ok' only if right, sure and unaided. Right with doubt or help is checked again. Wrong is a gap.
export function grade(a: Pick<Answered, 'right' | 'sure' | 'helped'>): Result {
  if (!a.right) return 'gap';
  return a.sure !== false && !a.helped ? 'ok' : 'again';
}

export interface TopicState {
  results: Record<string, Result>; // where each step stands now
  answers: Record<string, Answered>; // the latest answer to each step
  causes: Record<string, Cause>; // the cause given for that latest answer
  doubts: Record<string, string>;
  understood: Record<string, number>;
}

// Read the log from start to end and work out where each step of a topic stands.
export function topicState(log: LogEntry[], topic: string): TopicState {
  const state: TopicState = { results: {}, answers: {}, causes: {}, doubts: {}, understood: {} };
  for (const e of log) {
    if (e.topic !== topic) continue;
    if (e.kind === 'answer') {
      state.answers[e.step] = e;
      state.results[e.step] = grade(e);
      delete state.causes[e.step];
    } else if (e.kind === 'cause') {
      state.causes[e.step] = e;
      // An explanation that broke down in a question is a gap again, until it is explained once more.
      if (e.brokeAt) state.results[e.brokeAt] = 'gap';
    } else if (e.kind === 'status') {
      if (e.status === 'none') delete state.results[e.step];
      else state.results[e.step] = e.status;
    } else if (e.kind === 'understood') {
      state.understood[e.step] = e.level;
    } else if (e.kind === 'doubt') {
      if (e.text.trim()) state.doubts[e.step] = e.text.trim();
      else delete state.doubts[e.step];
    }
  }
  return state;
}

// Where each past question stands now, wherever you answered it. The last word counts: your answer, or the status you set.
export function resultsByQuestion(log: LogEntry[]): Map<string, Result> {
  const results = new Map<string, Result>();
  for (const e of log) {
    if (!e.question) continue;
    if (e.kind === 'answer') results.set(e.question, grade(e));
    else if (e.kind === 'status') {
      if (e.status === 'none') results.delete(e.question);
      else results.set(e.question, e.status);
    }
  }
  return results;
}

// Was this question opened before, in any topic or list, on an earlier visit?
export function seenBefore(log: LogEntry[], question: string, attempt: string): boolean {
  return log.some((e) => e.question === question && e.attempt !== attempt);
}

export interface Counts { explained: number; toExplain: number; solved: number; toSolve: number }

export function countSteps(steps: Step[], results: Record<string, Result>): Counts {
  const say = steps.filter((s) => s.k === 'say');
  const solve = steps.filter((s) => s.k !== 'say');
  const ok = (list: Step[]) => list.filter((s) => results[s.id] === 'ok').length;
  return { explained: ok(say), toExplain: say.length, solved: ok(solve), toSolve: solve.length };
}

// In a normal session, take the next step. When going through gaps, skip what is already known.
export function nextStep(steps: Step[], results: Record<string, Result>, at: number, gapsOnly: boolean): number {
  let n = at + 1;
  while (gapsOnly && n < steps.length && results[steps[n].id] === 'ok') n++;
  return n;
}

// Put two copies of the log together, for a restore. Nothing is lost and nothing is doubled.
export function mergeLogs(a: LogEntry[], b: LogEntry[]): LogEntry[] {
  const byId = new Map([...b, ...a].map((e) => [e.id, e]));
  return sortLog([...byId.values()]);
}

export const sortLog = (log: LogEntry[]): LogEntry[] => [...log].sort((a, b) => a.at.localeCompare(b.at));
