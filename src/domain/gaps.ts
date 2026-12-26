// The weekly gap list: everything still open, as short lines of text. No AI is used.
// A line leaves the list by itself once the step is answered well. A doubt stays until it is cleared.

import type { Counts, TopicState } from './log';
import { keyText, type OfficialQuestion } from './officialAnswer';
import { answerText, letters, type Step } from './topic';

const LABEL = { gap: 'Missed.', again: 'Right, but not sure or with help.' };

const mineAndKey = (mine: string, sure: boolean | null, key: string) => `I answered ${mine}${sure ? ' and was sure' : ''}. The answer is ${key}.`;

export function gapLines(steps: Step[], state: TopicState): Array<{ step: string; text: string }> {
  return steps.flatMap((s) => {
    const result = state.results[s.id], doubt = state.doubts[s.id];
    if (result !== 'gap' && result !== 'again' && !doubt) return [];
    const line = [s.q.replace(/[.?]*$/, (end) => (end.includes('?') ? '?' : '.'))];
    if (result === 'again') line.push(LABEL.again);
    if (result === 'gap') {
      line.push(s.k === 'say' ? 'I could not explain all of it.' : LABEL.gap);
      const answer = state.answers[s.id], cause = state.causes[s.id];
      if (answer && !answer.right && s.k !== 'say') {
        const mine = s.k === 'pyq' && s.opts ? letters(answer.answer ?? []) : String(answer.answer);
        line.push(mineAndKey(mine, answer.sure, answerText(s)));
      }
      const broke = cause?.brokeAt && steps.find((x) => x.id === cause.brokeAt);
      if (broke) line.push(`Broke at: ${broke.q}`);
      if (cause?.why.trim()) line.push(`Why: ${cause.why.trim()}`);
    }
    if (doubt) line.push(`Doubt: ${doubt}`);
    return [{ step: s.id, text: line.join(' ') }];
  });
}

// The same for questions answered from a paper, where only the official answer is known.
export function paperGapLines(questions: Record<string, OfficialQuestion>, state: TopicState): Array<{ step: string; text: string }> {
  return Object.keys({ ...state.results, ...state.doubts }).flatMap((number) => {
    const q = questions[number], result = state.results[number], doubt = state.doubts[number], answer = state.answers[number];
    if (!q || ((!result || result === 'ok') && !doubt)) return [];
    const line = [`${q.ref}.`], why = state.causes[number]?.why.trim();
    if (result === 'again') line.push(LABEL.again);
    if (result === 'gap') line.push(LABEL.gap);
    if (answer && !answer.right) line.push(mineAndKey(Array.isArray(answer.answer) ? letters(answer.answer) : String(answer.answer), answer.sure, keyText(q)));
    if (why) line.push(`Why: ${why}`);
    if (doubt) line.push(`Doubt: ${doubt}`);
    return [{ step: number, text: line.join(' ') }];
  });
}

export const countsText = (c: Counts) => `Explained ${c.explained} of ${c.toExplain}, solved ${c.solved} of ${c.toSolve}.`;

// One text for all topics, ready to paste into a message.
export function gapText(date: string, topics: Array<{ name: string; summary: string; lines: string[] }>): string {
  return [
    `My gaps, ${date}`,
    ...topics.map(({ name, summary, lines }) =>
      [
        `${name}. ${summary}`,
        ...lines.map((x, i) => `${i + 1}. ${x}`),
      ].join('\n'),
    ),
  ].join('\n\n');
}
