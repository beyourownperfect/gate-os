// One gap list for all topics. Copy it once a week and send it in one message.
import { useEffect, useRef, useState } from 'react';
import { loadQuestions, loadTopic } from '../data/topics';
import { countsText, gapLines, gapText, paperGapLines } from '../domain/gaps';
import { countSteps, topicState } from '../domain/log';
import { PAPERS, type OfficialQuestion } from '../domain/officialAnswer';
import type { Topic } from '../domain/topic';
import { useStudy } from '../useStudy';

export function GapsView() {
  const { log, topics, record } = useStudy();
  const [files, setFiles] = useState<Record<string, Topic>>({});
  const [questions, setQuestions] = useState<Record<string, OfficialQuestion>>({});
  const [failed, setFailed] = useState<string[]>([]);
  const [copied, setCopied] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const used = topics.filter((t) => log.some((e) => e.topic === t.id && ['answer', 'cause', 'doubt'].includes(e.kind)));
  useEffect(() => {
    for (const t of used) {
      loadTopic(t.id).then((f) => setFiles((all) => ({ ...all, [t.id]: f }))).catch(() => setFailed((names) => [...new Set([...names, t.name])]));
    }
  }, [topics, used.length]);
  const fromPapers = log.some((e) => e.topic === PAPERS);
  useEffect(() => {
    if (fromPapers) loadQuestions().then(setQuestions).catch(() => setFailed((names) => [...new Set([...names, 'the papers'])]));
  }, [fromPapers]);

  const ofTopics = used.filter((t) => files[t.id]).map((t) => {
    const state = topicState(log, t.id), steps = files[t.id].steps;
    return { id: t.id, name: t.name, state, summary: countsText(countSteps(steps, state.results)), lines: gapLines(steps, state), page: `#/topic/${t.id}/session/` };
  });
  const papers = topicState(log, PAPERS), answered = Object.values(papers.results);
  const parts = [...ofTopics, {
    id: PAPERS, name: 'Questions from the papers', state: papers, summary: `Right, sure and without help: ${answered.filter((r) => r === 'ok').length} of the ${answered.length} answered.`,
    lines: paperGapLines(questions, papers), page: '#/question/',
  }].filter((p) => p.lines.length > 0);
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
  const text = gapText(today, parts.map((p) => ({ ...p, lines: p.lines.map((l) => l.text) })));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied('Copied.');
    } catch {
      box.current?.select();
      setCopied(document.execCommand('copy') ? 'Copied.' : 'The text is selected. Press Ctrl+C to copy it.');
    }
  };
  return (
    <main className="page">
      <h1>My gaps</h1>
      {failed.length > 0 && <p role="alert" className="alert">These topics did not load, so their gaps are missing here: {failed.join(', ')}. Reload the page.</p>}
      {parts.length === 0 ? (
        <p className="big">Nothing is open yet. Missed questions, unsure answers and saved doubts collect here.</p>
      ) : (
        <>
          <p className="big">Everything still open, in all topics. Copy it once a week and send it to Claude in one message.</p>
          <div className="row"><button className="btn go" onClick={() => void copy()}>Copy the list</button><span role="status">{copied}</span></div>
          {parts.map((p) => (
            <section key={p.id}>
              <h2>{p.name}</h2>
              <ul className="gap-list">
                {p.lines.map((l) => (
                  <li key={l.step}>
                    <p>{l.text}</p>
                    <div className="row">
                      <a className="btn small" href={p.page + l.step}>{p.id === PAPERS ? 'Open this question' : 'Open this step'}</a>
                      {p.state.doubts[l.step] && (
                        <button className="btn small" onClick={() => void record({ kind: 'doubt', topic: p.id, step: l.step, attempt: crypto.randomUUID(), text: '' })}>My doubt is cleared</button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <details className="fold"><summary>See it as text</summary><div><textarea ref={box} readOnly rows={12} value={text} aria-label="Your gaps as text" /></div></details>
        </>
      )}
    </main>
  );
}
