// What GATE asks from this topic, what was archived, and the past questions with a short answer.
import { Paragraphs } from '../components/NoteBody';
import { pictureUrl } from '../data/topics';
import { questionNumber, type ShortAnswer, type Topic } from '../domain/topic';
import { useStudy } from '../useStudy';

export function MattersView({ topicId, topic }: { topicId: string; topic: Topic }) {
  const { record } = useStudy();
  const m = topic.matters!;
  const most = Math.max(...m.counts.map((c) => c[1]));
  // Once its answer is open, a question is no longer unseen.
  const opened = (q: ShortAnswer) =>
    void record({ kind: 'opened', topic: topicId, step: '', attempt: crypto.randomUUID(), question: questionNumber(q.url) });
  return (
    <main className="page">
      <h1>What GATE asks from {topic.short.toLowerCase()}</h1>
      <p className="big">{m.lead}</p>
      <div className="bars">
        {m.counts.map(([name, all, recent]) => (
          <div key={name}><span>{name}</span><i style={{ width: `${(100 * all) / most}%` }} /><span><strong>{all}</strong>, {recent} since 2016</span></div>
        ))}
      </div>
      <section><h2>Kept in the session</h2><ul>{m.kept.map(([what, why]) => <li key={what}><strong>{what}</strong> {why}</li>)}</ul></section>
      {m.archive.length > 0 && (
        <section>
          <h2>Archived from your notes</h2>
          <p>{m.archiveNote}</p>
          {m.archive.map((a) => (
            <details key={a.q} className="fold"><summary>{a.q}</summary><div>
              <p>{a.why}</p>{a.img.map((n) => <img key={n} src={pictureUrl(topicId, n)} alt={`Drawing: ${a.q}`} />)}<Paragraphs lines={a.text} />
            </div></details>
          ))}
        </section>
      )}
      <section>
        <h2>The other {m.more.length} past questions</h2>
        <p>Solve each one first, then open it. Opening it shows the answer, so it no longer counts as unseen.</p>
        {m.more.map((q) => (
          <details key={q.url} className="fold" onToggle={(e) => { if (e.currentTarget.open) opened(q); }}>
            <summary>{q.ref}</summary>
            <div><p><strong>{q.ans}</strong></p><p>{q.why}</p><p><a href={q.url} target="_blank" rel="noopener">Read it on GATE Overflow</a></p></div>
          </details>
        ))}
      </section>
    </main>
  );
}
