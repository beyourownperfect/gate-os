// The full note: contents first, then every idea with its short answer, the drawings and the questions that use it.
import { useEffect, useState } from 'react';
import { NoteBody, Paragraphs, TAG } from '../components/NoteBody';
import { Pictures } from '../components/pictures/Pictures';
import { pictureUrl } from '../data/topics';
import type { NumStep, SayStep, Topic } from '../domain/topic';
import { go } from '../useRoute';

type Part = SayStep | NumStep;

function NotePart({ topicId, topic, part: s, n }: { topicId: string; topic: Topic; part: Part; n: number }) {
  const used = topic.steps.filter((x) => x.k === 'pyq' && x.needs.includes(s.id));
  return (
    <article id={`note-${s.id}`} data-marks={s.id}>
      <h3><span>{n}</span>{s.q}</h3>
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
    </article>
  );
}

export function NoteView({ topicId, topic, wanted }: { topicId: string; topic: Topic; wanted?: string }) {
  const parts = topic.steps.filter((s): s is Part => s.k !== 'pyq');
  const groups = [...new Set(parts.map((s) => s.group))];
  const [here, setHere] = useState(wanted ?? parts[0]?.id);

  useEffect(() => {
    if (wanted) document.getElementById(`note-${wanted}`)?.scrollIntoView();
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
                  onClick={(e) => { if (wanted === s.id) { e.preventDefault(); document.getElementById(`note-${s.id}`)?.scrollIntoView(); } }}>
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
        {groups.map((g) => (
          <section key={g}>
            <h2>{g}</h2>
            {parts.filter((s) => s.group === g).map((s) => <NotePart key={s.id} topicId={topicId} topic={topic} part={s} n={parts.indexOf(s) + 1} />)}
          </section>
        ))}
      </main>
      <button className="btn go to-top" onClick={() => { go(`topic/${topicId}/note`); window.scrollTo(0, 0); }}>Contents</button>
    </div>
  );
}
