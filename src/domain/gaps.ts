// The gap list: everything still open. No AI is used.
// A gap leaves the list by itself once the step is answered well. A doubt stays until it is cleared.

import { UNDERSTOOD, type Counts, type Result, type TopicState } from './log';
import { keyText, type OfficialQuestion } from './officialAnswer';
import { answerText, letters, type Step } from './topic';

export type GapKind = 'missed' | 'unsure' | 'doubt';

export interface Gap {
  step: string;
  title: string;
  about?: string; // the syllabus topic, for a question from a paper
  kind: GapKind;
  explain?: boolean; // an idea to explain, not a question to solve
  mine?: string; // the wrong answer that was given
  sure?: boolean;
  key?: string; // the right answer
  broke?: string; // the idea that broke down
  why?: string;
  doubt?: string;
  url?: string; // where it opens, if not on its page in the app
  feel?: string; // how well you said you understood it
}

const kindOf = (result: Result | undefined): GapKind => (result === 'gap' ? 'missed' : result === 'again' ? 'unsure' : 'doubt');
export const GAP_LABEL: Record<GapKind, string> = { missed: 'Missed', unsure: 'Right, but not sure or with help', doubt: 'Saved doubt' };

function gapOf(id: string, state: TopicState, about: Pick<Gap, 'title' | 'about' | 'explain' | 'url'>, key: string, brokeName?: (idea: string) => string | undefined): Gap[] {
  const result = state.results[id], doubt = state.doubts[id], level = state.understood[id] ?? 0, answer = state.answers[id], cause = state.causes[id];
  if (result !== 'gap' && result !== 'again' && !doubt && !level) return [];
  const gap: Gap = { step: id, ...about, kind: kindOf(result) };
  if (result === 'gap') {
    if (answer && !answer.right && !about.explain) {
      gap.mine = Array.isArray(answer.answer) ? letters(answer.answer) : String(answer.answer);
      gap.sure = Boolean(answer.sure);
      gap.key = key;
    }
    gap.broke = (cause?.brokeAt && brokeName?.(cause.brokeAt)) || undefined;
    gap.why = cause?.why.trim() || undefined;
  }
  if (doubt) gap.doubt = doubt;
  if (level) gap.feel = UNDERSTOOD[level];
  return [gap];
}

export const topicGaps = (steps: Step[], state: TopicState): Gap[] =>
  steps.flatMap((s) => gapOf(s.id, state, { title: s.q, explain: s.k === 'say' }, answerText(s), (idea) => steps.find((x) => x.id === idea)?.q));

// A past question by its number: its name, its syllabus topic, and where it opens.
export interface About { ref: string; topic?: string; url: string }

// The same for questions that are in no topic. Only the ones from the papers have an official answer here.
export const paperGaps = (questions: Record<string, OfficialQuestion>, state: TopicState, about: Map<string, About>): Gap[] =>
  Object.keys({ ...state.results, ...state.doubts, ...state.understood }).flatMap((n) => {
    const q = questions[n], a = about.get(n);
    if (!q && !a) return [];
    return gapOf(n, state, { title: q?.ref ?? a!.ref, about: a?.topic, url: q ? undefined : a!.url }, q ? keyText(q) : '');
  });

// One gap as a line of text.
export function gapLine(g: Gap): string {
  const line = [`${g.title}${g.about ? ` (${g.about})` : ''}`.replace(/[.?]*$/, (end) => (end.includes('?') ? '?' : '.'))];
  if (g.kind === 'unsure') line.push(`${GAP_LABEL.unsure}.`);
  if (g.kind === 'missed') line.push(g.explain ? 'I could not explain all of it.' : `${GAP_LABEL.missed}.`);
  if (g.mine !== undefined) line.push(`I answered ${g.mine}${g.sure ? ' and was sure' : ''}. The answer is ${g.key}.`);
  if (g.broke) line.push(`Broke at: ${g.broke}`);
  if (g.why) line.push(`Why: ${g.why}`);
  if (g.feel) line.push(`I said: ${g.feel.replace(/([^?])$/, '$1.')}`);
  if (g.doubt) line.push(`Doubt: ${g.doubt}`);
  return line.join(' ');
}

export const countsText = (c: Counts) => `Explained ${c.explained} of ${c.toExplain}, solved ${c.solved} of ${c.toSolve}.`;

// One text for all topics, ready to paste into a message.
export function gapText(date: string, topics: Array<{ name: string; summary: string; gaps: Gap[] }>): string {
  return [
    `My gaps, ${date}`,
    ...topics.map(({ name, summary, gaps }) =>
      [
        `${name}. ${summary}`,
        ...gaps.map((g, i) => `${i + 1}. ${gapLine(g)}`),
      ].join('\n'),
    ),
  ].join('\n\n');
}
