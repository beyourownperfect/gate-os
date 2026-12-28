// The full note: contents first, then every idea with its short answer, the drawings and the questions that use it.
import { useEffect, useState } from 'react';
import { Fold, FoldAll, useFolds, type Folds } from '../components/Folds';
import { NoteBody, Paragraphs, TAG } from '../components/NoteBody';
import { Pictures } from '../components/pictures/Pictures';
import { countOwn } from '../data/ownPictures';
import { pictureUrl } from '../data/topics';
import { topicState, type Result } from '../domain/log';
import { marksOf } from '../domain/marks';
import type { NumStep, SayStep, Topic } from '../domain/topic';
import { go } from '../useRoute';
import { useStudy } from '../useStudy';

type Part = SayStep | NumStep;

function NotePart({ topicId, topic, part: s, n, folds, result, marked }: { topicId: string; topic: Topic; part: Part; n: number; folds: Folds; result?: Result; marked: number }) {
  const used = topic.steps.filter((x) => x.k === 'pyq' && x.needs.includes(s.id));
  // What a closed idea must still tell you, without giving the answer away.
  const chips = (
    <span className="chips">
      {result === 'gap' && <span className="chip missed">Missed</span>}
      {result === 'again' && <span className="chip unsure">Not sure</span>}
      {s.k === 'say' && s.fix && <span className="chip doubt">Corrected</span>}
      {marked > 0 && <span className="chip marked">{marked} highlighted</span>}
    </span>
  );
  return (
    <article id={`note-${s.id}`} data-marks={s.id}>
      <Fold id={s.id} folds={folds} look="row" title={<h3><span>{n}</span>{s.q}</h3>} side={chips}>
      {s.k === 'say' ? (
        <>
          {s.tag !== 'yours' && <span className="tag-label">{TAG[s.tag]}</span>}
          <ul className="short">{s.pts.map((p) => <li key={p}>{p}</li>)}</ul>
          <Pictures step={s} />
          <NoteBody topic={topicId} step={s} />
        </>
      ) : (
        <>
          <figure className="drawing"><img src={pictureUrl(topicId, s.img)} alt="Your question" /></figure>
          <details className="fold"><summary>Show the working</summary><div>
            <figure className="drawing"><img src={pictureUrl(topicId, s.wimg)} alt="Your working" /></figure><Paragraphs lines={s.work} />
          </div></details>
        </>
      )}
      {used.length > 0 && (
        <p className="used"><span>Used in</span>{used.map((x) => <a key={x.id} href={`#/topic/${topicId}/session/${x.id}`}>{x.q}</a>)}</p>
      )}
      </Fold>
    </article>
  );
}

export function NoteView({ topicId, topic, wanted }: { topicId: string; topic: Topic; wanted?: string }) {
  const parts = topic.steps.filter((s): s is Part => s.k !== 'pyq');
  const groups = [...new Set(parts.map((s) => s.group))];
  const folds = useFolds(`note/${topicId}`, () => true), group = (name: string) => `group/${name}`;
  const { log } = useStudy();
  const { results } = topicState(log, topicId), marks = marksOf(log).filter((m) => m.topic === topicId);
  const [here, setHere] = useState(wanted ?? parts[0]?.id);

  useEffect(() => {
    const part = parts.find((s) => s.id === wanted);
    if (part) {
      // A link to one idea opens it, and its group.
      folds.set([part.id, group(part.group)], true);
      requestAnimationFrame(() => document.getElementById(`note-${part.id}`)?.scrollIntoView());
    }
    else window.scrollTo(0, 0);
  }, [wanted]);
  // Mark the part you are reading in the contents.
  useEffect(() => {
    const watch = new IntersectionObserver(
      (seen) => seen.forEach((e) => { if (e.isIntersecting) setHere(e.target.id.slice(5)); }),
      { rootMargin: '-140px 0px -65% 0px' },
    );
    document.querySelectorAll('.full-note article').forEach((a) => watch.observe(a));
    return () => watch.disconnect();
  }, [topicId]);

  return (
    <div className="full-note">
      <nav aria-label="Contents of the note">
        <h2>Contents</h2>
        {groups.map((g) => (
          <div key={g}>
            <p>{g}</p>
            <ol>{parts.filter((s) => s.group === g).map((s) => (
              <li key={s.id}>
                <a href={`#/topic/${topicId}/note/${s.id}`} aria-current={here === s.id ? 'true' : undefined}
                  onClick={(e) => { if (wanted === s.id) { e.preventDefault(); folds.set([s.id, group(s.group)], true); requestAnimationFrame(() => document.getElementById(`note-${s.id}`)?.scrollIntoView()); } }}>
                  <span>{parts.indexOf(s) + 1}</span>{s.q}
                </a>
              </li>
            ))}</ol>
          </div>
        ))}
      </nav>
      <main>
        <h1>{topic.short}: your full note</h1>
        <p className="big">{topic.noteLead ?? 'In the order of your RemNote pages. The box on top of each part is the short answer. The drawings follow it.'}</p>
        {!countOwn().length && <p className="soft own-missing">Your own screenshots are not on this device yet. <a href="#/backup">Add your picture file</a></p>}
        <div className="row"><FoldAll ids={parts.map((s) => s.id)} folds={folds} what="ideas" close="Close all and test yourself" />
          {parts.every((s) => !folds.isOpen(s.id)) && <span className="soft">Say each answer out loud, then open it.</span>}</div>
        {groups.map((g) => {
          const mine = parts.filter((s) => s.group === g);
          return (
            <Fold key={g} id={group(g)} folds={folds} title={<h2>{g}</h2>} side={<span className="chip done">{mine.length} {mine.length === 1 ? 'idea' : 'ideas'}</span>}>
              {mine.map((s) => <NotePart key={s.id} topicId={topicId} topic={topic} part={s} n={parts.indexOf(s) + 1} folds={folds}
                result={results[s.id]} marked={marks.filter((m) => m.step === s.id).length} />)}
            </Fold>
          );
        })}
      </main>
      <button className="btn go to-top" onClick={() => { go(`topic/${topicId}/note`); window.scrollTo(0, 0); }}>Contents</button>
    </div>
  );
}
