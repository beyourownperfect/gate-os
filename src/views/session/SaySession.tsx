// Say it out loud with the note closed, then open the note and tick what you said.
import { NoteBody, TAG } from '../../components/NoteBody';
import { Pictures } from '../../components/pictures/Pictures';
import type { SayStep } from '../../domain/topic';
import { useStudy } from '../../useStudy';
import type { StepProps } from './types';

export function SaySession({ step: s, topicId, state, draft, setDraft, answer, next }: StepProps<SayStep>) {
  const { log } = useStudy();
  if (!draft.open) {
    return (
      <>
        <span className="kind">{state.results[s.id] === 'gap' ? 'This was a gap. Explain it again' : 'Explain it out loud'}</span>
        <h1>{s.q}</h1>
        <p className="big">Say your answer as if an interviewer had asked. Your note stays closed until you finish.</p>
        <div className="row">
          <button className="btn go" onClick={() => setDraft({ open: true })}>I said it. Show my note</button>
          <button className="btn" onClick={() => setDraft({ open: true, cannot: true })}>I can't explain this yet</button>
        </div>
        <p className="soft keys">Press Enter when you have said it.</p>
      </>
    );
  }
  const said = draft.said ?? [], all = said.length === s.pts.length;
  const finish = async () => {
    // What you could not say before the note opened stays a gap, even if it is clear now.
    const saved = await answer({ answer: draft.cannot ? [] : said, right: all && !draft.cannot, sure: null, helped: Boolean(draft.cannot) });
    if (saved) next();
  };
  return (
    <>
      <span className="kind">{TAG[s.tag]}</span>
      <h1>{s.q}</h1>
      <Pictures step={s} />
      <div className="note" data-marks={s.id}><NoteBody topic={topicId} step={s} /></div>
      {!log.some((e) => e.kind === 'mark') && <p className="soft">Want to remember a line? Select it and choose Highlight.</p>}
      {draft.cannot ? (
        <>
          <h2>Cover these points when you explain it</h2>
          <ul data-marks={s.id}>{s.pts.map((p) => <li key={p}>{p}</li>)}</ul>
          <div className="row"><button className="btn go" onClick={() => void finish()}>Continue</button><span>It comes back as a gap, so you can explain it without the note.</span></div>
        </>
      ) : (
        <>
          <h2>Which of these did you say?</h2>
          <div className="options">
            {s.pts.map((p, i) => (
              <button key={i} className="btn" data-key={i + 1} aria-pressed={said.includes(i)}
                onClick={() => setDraft({ said: said.includes(i) ? said.filter((x) => x !== i) : [...said, i].sort() })}>
                <kbd>{i + 1}</kbd><span>{p}</span>
              </button>
            ))}
          </div>
          <div className="row">
            <button className="btn go" onClick={() => void finish()}>Continue</button>
            <span>{all ? 'You covered every point.' : 'Leave a point untapped if you missed it. It comes back as a gap.'}</span>
          </div>
        </>
      )}
    </>
  );
}
