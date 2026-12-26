// A small question from your own notes, with a number as the answer.
import { NumberAnswer } from '../../components/NumberAnswer';
import { Paragraphs } from '../../components/NoteBody';
import { pictureUrl } from '../../data/topics';
import type { NumStep } from '../../domain/topic';
import { play } from '../../fun/sounds';
import type { StepProps } from './types';
import { WhyMissed } from './WhyMissed';

export function NumberSession({ step: s, topicId, topic, draft, setDraft, answer, next }: StepProps<NumStep>) {
  const right = draft.value === s.ans;
  return (
    <>
      <span className="kind">Use it. A question from your own notes</span>
      <h1 className="ref">{s.q}</h1>
      <img className="question own" src={pictureUrl(topicId, s.img)} alt={`Question from your notes. ${s.q}`} />
      {draft.value === undefined ? (
        <NumberAnswer main onAnswer={async (n) => {
          if (await answer({ answer: n, right: n === s.ans, sure: null, helped: false })) {
            play(n === s.ans ? 'right' : 'wrong');
            setDraft({ value: n });
          }
        }} />
      ) : (
        <>
          <div className="note" data-marks={s.id}>
            <h2>{right ? `Correct: ${s.ans}` : `The answer is ${s.ans}. You had ${draft.value}.`}</h2>
            <Paragraphs lines={s.work} />
            <img src={pictureUrl(topicId, s.wimg)} alt="Your worked drawing" />
          </div>
          {!right && <WhyMissed ideas={topic.steps.filter((x) => s.needs.includes(x.id))} draft={draft} setDraft={setDraft} />}
          <button className="btn go" onClick={next}>Continue</button>
        </>
      )}
    </>
  );
}
