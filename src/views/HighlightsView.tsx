// Every highlight from every topic. "Read" shows them, "Test me" hides them until you have said them.
import { useEffect, useState } from 'react';
import { NotesBar } from '../components/NotesBar';
import { Fold, FoldAll, useFolds } from '../components/Folds';
import { loadTopic } from '../data/topics';
import { dayOf, marksOf, paragraphsOf, placeMarks, type Mark } from '../domain/marks';
import type { Topic } from '../domain/topic';
import { useStudy } from '../useStudy';

const dateOf = (day: number) => new Date(day * 86_400_000).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });

function MarkedText({ mark, hidden }: { mark: Mark; hidden: boolean }) {
  let end = 0;
  const pieces = mark.ranges.map(([from, to]) => {
    const before = mark.text.slice(end, from);
    end = to;
    return (
      <span key={from}>{before}{hidden
        ? <span className="blank" style={{ width: `${Math.min(to - from, 60)}ch` }}><span className="sr">hidden words</span></span>
        : <mark>{mark.text.slice(from, to)}</mark>}
      </span>
    );
  });
  return <p className="marked-text">{pieces}{mark.text.slice(end)}</p>;
}

function MarkCard({ mark, topic, test }: { mark: Mark; topic?: Topic; test: boolean }) {
  const { record } = useStudy();
  const [visit, setVisit] = useState(''); // one look at the hidden words; it gives the answer its id, so a double click counts once
  const entry = { topic: mark.topic, step: mark.step, text: mark.text };
  const step = topic?.steps.find((s) => s.id === mark.step);
  const changed = step && placeMarks([mark], paragraphsOf(step)).lost.length > 0;
  const recall = async (kind: 'remembered' | 'notYet') => {
    if (await record({ ...entry, kind, attempt: visit, id: `${visit}-recall` })) setVisit('');
  };
  const remove = async () => {
    for (const [from, to] of mark.ranges) if (!(await record({ ...entry, kind: 'unmark', from, to, attempt: crypto.randomUUID() }))) break;
  };
  return (
    <div className="highlight">
      <MarkedText mark={mark} hidden={test && !visit} />
      {changed && <p className="soft">The note has changed since you marked this. This is the old text.</p>}
      <div className="row">
        {!test ? (
          <>
            <button className="link" onClick={() => void remove()}>Remove</button>
            <span className="soft">{mark.due <= dayOf(new Date()) ? 'To recall today' : `Comes back on ${dateOf(mark.due)}`}</span>
          </>
        ) : visit ? (
          <>
            <button className="btn small" onClick={() => void recall('remembered')}>I remembered</button>
            <button className="btn small" onClick={() => void recall('notYet')}>Not yet</button>
          </>
        ) : <button className="btn small go" onClick={() => setVisit(crypto.randomUUID())}>I said it. Show it</button>}
      </div>
    </div>
  );
}

export function HighlightsView() {
  const { log, topics } = useStudy();
  const [files, setFiles] = useState<Record<string, Topic>>({});
  const [test, setTest] = useState(false);
  const marks = marksOf(log), today = dayOf(new Date()), due = marks.filter((m) => m.due <= today), shown = test ? due : marks;
  const folds = useFolds('highlights', () => true);
  const used = [...new Set([...topics.map((t) => t.id), ...marks.map((m) => m.topic)])].filter((id) => marks.some((m) => m.topic === id));
  useEffect(() => {
    // If a topic does not load, its highlights are still shown, only without the name of the step.
    for (const id of used) loadTopic(id).then((f) => setFiles((all) => ({ ...all, [id]: f }))).catch(() => undefined);
  }, [used.join()]);

  if (!marks.length) {
    return (
      <><NotesBar here="highlights" /><main className="page">
        <h1>Highlights</h1>
        <p className="big">Nothing is highlighted yet.</p>
        <p>Select words in a note or a solution, then choose Highlight. On a keyboard you can press H. They collect here, so you can read them again or test yourself on them.</p>
      </main></>
    );
  }
  return (
    <><NotesBar here="highlights" /><main className="page">
      <h1>Highlights</h1>
      <div className="row" role="group" aria-label="How to go through them">
        <button className="btn small" aria-pressed={!test} onClick={() => setTest(false)}>Read</button>
        <button className="btn small" aria-pressed={test} onClick={() => setTest(true)}>Test me{due.length > 0 && ` (${due.length} today)`}</button>
        <FoldAll ids={used.filter((id) => shown.some((m) => m.topic === id))} folds={folds} what="topics" />
      </div>
      <p>{!test ? 'Everything you marked, in the order of each topic.'
        : due.length ? 'Say the hidden words out loud, then look. What you remember comes back after 2, 7 and 21 days.'
          : `Nothing is left for today. The next ones come back on ${dateOf(Math.min(...marks.map((m) => m.due)))}.`}</p>
      {used.map((id) => {
        const topic = files[id], mine = shown.filter((m) => m.topic === id), order = topic?.steps.map((s) => s.id) ?? [];
        const ids = [...new Set([...order, ...mine.map((m) => m.step)])].filter((s) => mine.some((m) => m.step === s));
        return ids.length > 0 && (
          <Fold key={id} id={id} folds={folds} title={<h2>{topics.find((t) => t.id === id)?.name ?? id}</h2>}
            side={<span className="chips">{!test && mine.some((m) => m.due <= today) && <span className="chip unsure">{mine.filter((m) => m.due <= today).length} today</span>}<span className="chip done">{mine.length} {test ? 'to recall' : 'marked'}</span></span>}>
            <div className="fold-body">
            {ids.map((stepId) => {
              const step = topic?.steps.find((s) => s.id === stepId);
              return (
                <div key={stepId} className="highlight-group">
                  <h3>{step ? step.q : topic ? 'From an older version of the note' : 'Loading…'}</h3>
                  {mine.filter((m) => m.step === stepId).map((m) => <MarkCard key={m.text} mark={m} topic={topic} test={test} />)}
                  {step && (step.k === 'pyq'
                    ? <a href={`#/topic/${id}/session/${stepId}`}>Go to this question</a>
                    : <a href={`#/topic/${id}/note/${stepId}`}>Open this part of the note</a>)}
                </div>
              );
            })}
            </div>
          </Fold>
        );
      })}
    </main></>
  );
}
