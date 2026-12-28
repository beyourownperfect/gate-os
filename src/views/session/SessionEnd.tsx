import { useEffect } from 'react';
import { play } from '../../fun/sounds';
import type { Counts, Result } from '../../domain/log';
import type { Step } from '../../domain/topic';

interface Props { counts: Counts; open: Step[]; results: Record<string, Result>; onGaps: () => void; onRestart: () => void }

export function SessionEnd({ counts: c, open, results, onGaps, onRestart }: Props) {
  useEffect(() => play('bell'), []);
  const untried = open.filter((s) => !results[s.id]).length;
  return (
    <>
      <h1>{open.length ? 'You know where the gaps are' : 'You can explain this and use it, today'}</h1>
      <p className="big">{open.length ? 'Go through the steps below again. You have shown you know the rest.' : 'Doing it right after studying is not proof yet. Try again in about a week.'}</p>
      <div className="sum">
        <div><strong>Explained out loud</strong><span>{c.explained} of {c.toExplain}</span></div>
        <div><strong>Solved, sure and without help</strong><span>{c.solved} of {c.toSolve}</span></div>
        {untried > 0 && <div><strong>Not tried yet</strong><span>{untried}</span></div>}
      </div>
      {open.length > 0 && <ul>{open.map((s) => <li key={s.id}>{s.q}</li>)}</ul>}
      <div className="row">
        {open.length > 0 && <button className="btn go" onClick={onGaps}>Go through the gaps now</button>}
        <a className="btn" href="#/gaps">See my gaps as a list</a>
        <button className="btn" onClick={onRestart}>Do the whole traversal again</button>
      </div>
      <p className="soft">Doing it again keeps every earlier answer.</p>
    </>
  );
}
