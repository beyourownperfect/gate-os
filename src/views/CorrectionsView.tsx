import { asList, type Topic } from '../domain/topic';

// Everything Claude corrected, drafted or left out in this topic, in the open.
export function CorrectionsView({ topic }: { topic: Topic }) {
  const archived = (topic.matters?.archive ?? []).flatMap((a) => a.text).filter((t) => t.startsWith('Corrected: '));
  const fixes = [
    ...topic.steps.flatMap((s) => (s.k === 'say' ? asList(s.fix) : [])),
    ...archived.map((t) => t[11].toUpperCase() + t.slice(12)),
  ];
  const drafted = topic.steps.filter((s) => s.k === 'say' && s.tag !== 'yours');
  return (
    <main className="page">
      <h1>What Claude changed</h1>
      <section><h2>Corrections to your notes</h2>{fixes.length ? <ul>{fixes.map((t) => <li key={t}>{t}</li>)}</ul> : <p>None.</p>}</section>
      <section>
        <h2>Parts Claude drafted</h2>
        <p>Your notes did not cover these, so check them before you trust them.</p>
        <ul>{drafted.map((s) => <li key={s.id}>{s.q}</li>)}<li>{topic.checked}</li></ul>
      </section>
      <section><h2>Not covered yet</h2><p>{topic.uncovered}</p></section>
    </main>
  );
}
