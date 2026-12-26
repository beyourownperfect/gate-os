// The full solution of a past question.
import type { ReactNode } from 'react';
import { NumberAnswer } from '../../components/NumberAnswer';
import { Paragraphs } from '../../components/NoteBody';
import { Pictures } from '../../components/pictures/Pictures';
import { WHEN_NOT, WHY_IT_WORKS } from '../../domain/marks';
import { LETTERS, type PastQuestionStep, type Variation } from '../../domain/topic';

function ChangeOneThing({ change: c, given, onAnswer }: { change: Variation; given?: number; onAnswer: (n: number) => void }) {
  const right = c.opts ? c.a : c.ans;
  return (
    <section className="touch" data-part="variation">
      <h3>Change one thing</h3>
      <p>{c.q}</p>
      {given !== undefined ? <p><strong>{given === right ? 'Correct.' : `The answer is ${c.opts ? c.opts[c.a!] : c.ans}.`}</strong> {c.why}</p>
        : c.opts ? <div className="row">{c.opts.map((o, i) => <button key={i} className="btn" data-variation={i} onClick={() => onAnswer(i)}>{o}</button>)}</div>
          : <NumberAnswer onAnswer={onAnswer} />}
    </section>
  );
}

// Why each wrong option is wrong, or where a wrong number comes from. Your own answer comes first.
function wrongAnswers(s: PastQuestionStep, mine: number[]) {
  const all = s.opts
    ? (s.why as Array<string | null>).flatMap((why, i) => (why ? [{ name: `${LETTERS[i]}. ${s.opts![i]}`, why, mine: mine.includes(i) }] : []))
    : (s.why as Array<[number, string]>).map(([n, why]) => ({ name: String(n), why, mine: mine.includes(n) }));
  return all.sort((a, b) => Number(b.mine) - Number(a.mine));
}

interface Props {
  step: PastQuestionStep;
  right: boolean;
  mine: number[];
  variation?: number;
  onVariation: (n: number) => void;
  children: ReactNode; // what comes after the solution
}

export function Solution({ step: s, right, mine, variation, onVariation, children }: Props) {
  const [quick, whyItWorks, whenNot] = s.fast;
  return (
    <div className="solution" data-marks={s.id}>
      <section>
        <h3>Write it like this</h3>
        <div className="work">{s.work.map(([line, reason], i) => <div key={i}><p>{line}</p><p className="soft">{reason}</p></div>)}</div>
      </section>
      <section className="fast">
        <h3>The fast way in the exam</h3>
        <p className="big">{quick}</p>
        <p><strong>{WHY_IT_WORKS}</strong> {whyItWorks}</p>
        <p><strong>{WHEN_NOT}</strong> {whenNot}</p>
      </section>
      <Pictures step={s} />
      <section>
        <h3>{!s.opts ? 'Where a wrong number comes from' : right ? 'Why the other options are wrong' : 'Why your option and the others are wrong'}</h3>
        {wrongAnswers(s, mine).map((w) => (
          <div key={w.name} className={w.mine ? 'wrong mine' : 'wrong'}><strong>{w.name}{w.mine && ' (your answer)'}</strong><p>{w.why}</p></div>
        ))}
        {s.watch && <p>{s.watch}</p>}
      </section>
      <section>
        <h3>Other ways to see it</h3>
        {s.ways.map(([name, lines]) => <details key={name} className="fold"><summary>{name}</summary><div><Paragraphs lines={lines} /></div></details>)}
      </section>
      <section><h3>The general rule</h3><p>{s.rule}</p></section>
      <section>
        <h3>From the discussion</h3>
        <p>{s.talk || 'Claude could not open this discussion, so nothing here comes from it.'}</p>
        <a href={s.url} target="_blank" rel="noopener">Open it on GATE Overflow</a>
      </section>
      <ChangeOneThing change={s.change} given={variation} onAnswer={onVariation} />
      <p className="keep">{s.keep}</p>
      {children}
    </div>
  );
}
