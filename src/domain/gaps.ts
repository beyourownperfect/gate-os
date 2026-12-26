// The weekly gap list: everything still open, as short lines of text. No AI is used.
// A line leaves the list by itself once the step is answered well. A doubt stays until it is cleared.

import type { Counts, TopicState } from './log';
import { answerText, letters, type Step } from './topic';

const LABEL = { gap: 'Missed.', again: 'Right, but not sure or with help.' };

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
        line.push(`I answered ${mine}${answer.sure ? ' and was sure' : ''}. The answer is ${answerText(s)}.`);
      }
      const broke = cause?.brokeAt && steps.find((x) => x.id === cause.brokeAt);
      if (broke) line.push(`Broke at: ${broke.q}`);
      if (cause?.why.trim()) line.push(`Why: ${cause.why.trim()}`);
    }
    if (doubt) line.push(`Doubt: ${doubt}`);
    return [{ step: s.id, text: line.join(' ') }];
  });
}

// One text for all topics, ready to paste into a message.
export function gapText(date: string, topics: Array<{ name: string; counts: Counts; lines: string[] }>): string {
  return [
    `My gaps, ${date}`,
    ...topics.map(({ name, counts: c, lines }) =>
      [
        `${name}. Explained ${c.explained} of ${c.toExplain}, solved ${c.solved} of ${c.toSolve}.`,
        ...lines.map((x, i) => `${i + 1}. ${x}`),
      ].join('\n'),
    ),
  ].join('\n\n');
}
