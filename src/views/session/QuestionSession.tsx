// A past GATE question: answer it, say how sure you are, then see the solution.
import { NumberAnswer } from '../../components/NumberAnswer';
import { NoteBody } from '../../components/NoteBody';
import { Pictures } from '../../components/pictures/Pictures';
import { pictureUrl } from '../../data/topics';
import { grade } from '../../domain/log';
import { TESTS } from '../../domain/marks';
import { answerText, asList, LETTERS, rightNumber, type PastQuestionStep, type SayStep } from '../../domain/topic';
import { play } from '../../fun/sounds';
import { Solution } from './Solution';
import type { StepProps } from './types';
import { WhyMissed } from './WhyMissed';

const same = (a: number[], b: number[]) => [...a].sort().join() === [...b].sort().join();

// The question as a picture, as text, or both. On a phone the text takes over, because the picture is too small there.
export function QuestionFace({ topicId, step: s }: { topicId: string; step: PastQuestionStep }) {
  const options = s.opts ? `, with options ${s.opts.map((o, i) => `${LETTERS[i]}: ${o}`).join('; ')}` : '';
  return (
    <>
      {s.img && <img className={`question ${s.ask ? 'wide-only' : ''}`} src={pictureUrl(topicId, s.img)} alt={`${s.q}. ${(s.ask ?? []).flat().join(' ')}${options}`} />}
      {s.ask && (
        <div className={`ask ${s.img ? 'narrow-only' : ''}`}>
          {s.ask.map((t, i) => (Array.isArray(t) ? <p key={i} className="code">{t[0]}</p> : <p key={i}>{t}</p>))}
          <p className="soft">Reworded to fit here. <a href={s.url} target="_blank" rel="noopener">The original is on GATE Overflow.</a></p>
        </div>
      )}
    </>
  );
}

// "I haven't learned this yet": the ideas behind the question, one at a time, each explained back out loud.
function LearnIdeas({ topicId, ideas, draft, setDraft }: { topicId: string; ideas: SayStep[] } & Pick<StepProps<PastQuestionStep>, 'draft' | 'setDraft'>) {
  const at = draft.idea!, idea = ideas[at];
  const done = () => setDraft(at + 1 < ideas.length ? { idea: at + 1, closed: false } : { idea: undefined, closed: false, helped: true });
  return (
    <>
      <span className="kind">Idea {at + 1} of the {ideas.length} this question needs</span>
      <h1>{idea.q}</h1>
      {draft.closed ? (
        <>
          <p className="big">Now say it out loud, without looking.</p>
          <div className="row"><button className="btn go" onClick={done}>I explained it</button><button className="btn" onClick={() => setDraft({ closed: false })}>Show me again</button></div>
        </>
      ) : (
        <>
          <Pictures step={idea} />
          <div className="note" data-marks={idea.id}><NoteBody topic={topicId} step={idea} /></div>
          <button className="btn go" onClick={() => setDraft({ closed: true })}>Close it and let me explain</button>
        </>
      )}
    </>
  );
}

interface Props extends StepProps<PastQuestionStep> { notLearned: () => Promise<boolean>; nextName: string }

export function QuestionSession({ step: s, topicId, topic, draft, setDraft, answer, next, notLearned, nextName }: Props) {
  const ideas = topic.steps.filter((x) => s.needs.includes(x.id));
  const toLearn = ideas.filter((x): x is SayStep => x.k === 'say');
  if (draft.idea !== undefined && toLearn[draft.idea]) return <LearnIdeas topicId={topicId} ideas={toLearn} draft={draft} setDraft={setDraft} />;

  const several = Array.isArray(s.a), key = asList(s.a), picked = draft.picked ?? [];
  const hasAnswer = s.opts ? picked.length > 0 : draft.value !== undefined;
  const right = s.opts ? same(picked, key) : rightNumber(s, draft.value);
  const answered = draft.sure !== undefined, hints = draft.hints ?? 0, helped = Boolean(draft.helped) || hints > 0;

  const pick = (i: number) => {
    if (answered) return;
    if (!several) setDraft({ picked: [i] });
    else setDraft({ picked: picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i].sort() });
  };
  const commit = async (sure: boolean) => {
    if (await answer({ answer: s.opts ? picked : draft.value!, right, sure, helped })) {
      play(right ? 'right' : 'wrong');
      setDraft({ sure });
    }
  };

  const question = (
    <>
      <span className="kind">{draft.helped ? 'The same question again, now with the ideas behind it' : 'Past question'}</span>
      <h1 className="ref">{s.q}</h1>
      <QuestionFace topicId={topicId} step={s} />
      {s.opts ? (
        <>
          {several && !answered && <p><strong>One or more options are correct. Pick all of them.</strong></p>}
          <div className="options pair">
            {s.opts.map((o, i) => (
              <button key={i} className={`btn ${answered && key.includes(i) ? 'right' : picked.includes(i) ? 'picked' : ''}`} data-key={i + 1} aria-pressed={picked.includes(i)} onClick={() => pick(i)}>
                <kbd>{LETTERS[i]}</kbd><span>{o}</span>
              </button>
            ))}
          </div>
        </>
      ) : draft.value === undefined ? <NumberAnswer main onAnswer={(n) => setDraft({ value: n })} />
        : <p className="big">Your answer: <strong>{draft.value}</strong></p>}
    </>
  );

  if (!answered) {
    const penalty = !s.opts ? 'A number answer has no negative marks, but this still'
      : several ? 'This kind of question has no negative marks, but you need every correct option and no wrong one. This'
        : 'In the exam, a wrong option costs marks. This';
    return (
      <>
        {question}
        {hasAnswer ? (
          <>
            <h2>How sure are you?</h2>
            <div className="row">
              <button className="btn go" data-sound="none" onClick={() => void commit(true)}>I'm sure</button>
              <button className="btn" data-sound="none" onClick={() => void commit(false)}>Not sure</button>
              {!s.opts && <button className="link" onClick={() => setDraft({ value: undefined })}>Change my number</button>}
            </div>
            <p className="soft">{penalty} shows which answers you can trust.</p>
          </>
        ) : (
          <div className="row">
            {hints < ideas.length && <button className="btn" onClick={() => setDraft({ hints: hints + 1 })}>{hints ? 'Another hint' : 'Give me a hint'}</button>}
            {!draft.helped && toLearn.length > 0 && (
              <button className="btn" onClick={async () => { if (await notLearned()) setDraft({ idea: 0, closed: false }); }}>I haven't learned this yet</button>
            )}
          </div>
        )}
        {hints > 0 && <div className="touch"><strong>You need to be able to explain:</strong>{ideas.slice(0, hints).map((x) => <p key={x.id}>{x.q}</p>)}</div>}
      </>
    );
  }

  const result = grade({ right, sure: draft.sure!, helped });
  let head = `${draft.sure ? 'You were sure, but the answer is' : 'The answer is'} ${answerText(s)}`;
  if (result === 'ok') head = 'Correct, and you were sure';
  else if (right) head = draft.sure ? 'Correct, with help' : 'Correct, but you were not sure. It comes back';

  if (right && !draft.reasoned) {
    return (
      <>
        {question}
        <div className="note">
          <h2>{head}</h2>
          <p>Before you look, {s.opts ? 'say why each of the other options is wrong.' : 'say the steps that lead to your number.'}</p>
          <button className="btn go" onClick={() => setDraft({ reasoned: true })}>I said it. Show the solution</button>
        </div>
      </>
    );
  }

  // After a miss, the steps open one at a time.
  const shown = right ? s.steps.length : draft.shown ?? 1, whole = shown >= s.steps.length;
  return (
    <>
      {question}
      <div className="note" data-marks={s.id}>
        <h2>{head}</h2>
        <p><strong>{TESTS}</strong> {s.see}</p>
        <ol className="steps">{s.steps.slice(0, shown).map((t, i) => <li key={i}><p>{t}</p></li>)}</ol>
        {!whole && <div className="row"><button className="btn go" onClick={() => setDraft({ shown: shown + 1 })}>Next step</button><span className="soft">Try to say it before you open it.</span></div>}
      </div>
      {whole && (
        <Solution step={s} right={right} mine={s.opts ? picked : [draft.value!]} variation={draft.variation} onVariation={(variation) => setDraft({ variation })}>
          {!right && <WhyMissed ideas={ideas} draft={draft} setDraft={setDraft} />}
          <button className="btn go" onClick={next}>{nextName}</button>
        </Solution>
      )}
    </>
  );
}
