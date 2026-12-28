// What GATE asks from this topic, what was archived, and the past questions with a short answer.
import { useEffect } from 'react';
import { cameFrom } from '../cameFrom';
import { Fold, useFolds } from '../components/Folds';
import { Paragraphs } from '../components/NoteBody';
import { pictureUrl } from '../data/topics';
import { questionNumber, type ShortAnswer, type Topic } from '../domain/topic';
import { useStudy } from '../useStudy';

export function MattersView({ topicId, topic, wanted }: { topicId: string; topic: Topic; wanted?: string }) {
  const { record } = useStudy();
  const m = topic.matters!;
  const folds = useFolds(`matters/${topicId}`, (id) => id === 'kept');
  // The syllabus links to one short answer by its question number. It opens there.
  useEffect(() => {
    if (!wanted) return;
    folds.set(['more'], true);
    requestAnimationFrame(() => {
      const answer = document.getElementById(`short-${wanted}`) as HTMLDetailsElement | null;
      if (answer) { answer.open = true; answer.scrollIntoView({ block: 'center' }); }
    });
  }, [wanted]);
  const most = Math.max(...m.counts.map((c) => c[1]));
  // Once its answer is open, a question is no longer unseen.
  const opened = (q: ShortAnswer) =>
    void record({ kind: 'opened', topic: topicId, step: '', attempt: crypto.randomUUID(), question: questionNumber(q.url) });
  return (
    <main className="page">
      {wanted && cameFrom().page !== '' && <a href={`#/${cameFrom().page}`}>{cameFrom().back}</a>}
      <h1>What GATE asks from {topic.short.split(' ').map((word) => (word === word.toUpperCase() ? word : word.toLowerCase())).join(' ')}</h1>
      <p className="big">{m.lead}</p>
      <div className="bars">
        {m.counts.map(([name, all, recent]) => (
          <div key={name}><span>{name}</span><i style={{ width: `${(100 * all) / most}%` }} /><span><strong>{all}</strong>, {recent} since 2016</span></div>
        ))}
      </div>
      <Fold id="kept" folds={folds} title={<h2>Kept in the traversal</h2>}><div className="fold-body"><ul>{m.kept.map(([what, why]) => <li key={what}><strong>{what}</strong> {why}</li>)}</ul></div></Fold>
      {m.archive.length > 0 && (
        <Fold id="archive" folds={folds} title={<h2>Archived from your notes</h2>} side={<span className="chip done">{m.archive.length}</span>}><div className="fold-body">
          <p>{m.archiveNote}</p>
          {m.archive.map((a) => (
            <details key={a.q} className="fold"><summary>{a.q}</summary><div>
              <p>{a.why}</p>{a.img.map((n) => <img key={n} src={pictureUrl(topicId, n)} alt={`Drawing: ${a.q}`} />)}<Paragraphs lines={a.text} />
            </div></details>
          ))}
        </div></Fold>
      )}
      <Fold id="more" folds={folds} title={<h2>The other past questions</h2>} side={<span className="chip done">{m.more.length}</span>}><div className="fold-body">
        <p>Solve each one first, then open it. Opening it shows the answer, so it no longer counts as unseen.</p>
        {m.more.map((q) => (
          <details key={q.url} id={`short-${questionNumber(q.url)}`} className="fold" onToggle={(e) => { if (e.currentTarget.open) opened(q); }}>
            <summary>{q.ref}</summary>
            <div><p><strong>{q.ans}</strong></p><p>{q.why}</p><p><a href={q.url} target="_blank" rel="noopener">Read it on GATE Overflow</a></p></div>
          </details>
        ))}
      </div></Fold>
    </main>
  );
}
