// How your latest answer to a past question went, wherever you gave it.
import { grade, type Answered } from '../domain/log';

const MARK = { ok: ['✓', 'right and sure'], again: ['?', 'right, but not sure or with help'], gap: ['✗', 'missed'] };

export function AnswerMark({ answer }: { answer: Answered }) {
  const result = grade(answer), [sign, said] = MARK[result];
  return <b className={`answered ${result}`} role="img" aria-label={`Your last answer: ${said}`}>{sign}</b>;
}
