// Everything still open, one block for each topic. Copy it once a week and send it in one message.
import { useEffect, useRef, useState } from 'react';
import { NotesBar } from '../components/NotesBar';
import { Fold, FoldAll, useFolds } from '../components/Folds';
import { loadCoverage, loadQuestions, loadTopic } from '../data/topics';
import { countsText, GAP_LABEL, gapText, paperGaps, topicGaps, type About, type Gap, type GapKind } from '../domain/gaps';
import { countSteps, resultsByQuestion, topicState } from '../domain/log';
import { PAPERS, type OfficialQuestion } from '../domain/officialAnswer';
import { shortAnswerPages } from '../domain/paper';
import { shortName } from '../domain/roadmap';
import { questionNumber, type Topic } from '../domain/topic';
import { useStudy } from '../useStudy';
import { useTopicFiles } from '../useTopicSteps';

interface Part { id: string; name: string; summary: string; gaps: Gap[]; page: string }

const SHORT: Array<[GapKind, string, string]> = [['missed', 'missed', 'missed'], ['unsure', 'not sure', 'not sure'], ['doubt', 'doubt', 'doubts']];
function Chips({ gaps }: { gaps: Gap[] }) {
  return (
    <span className="chips">
      {SHORT.map(([kind, one, many]) => {
        const n = gaps.filter((g) => g.kind === kind).length;
        return n > 0 && <span key={kind} className={`chip ${kind}`}>{n} {n === 1 ? one : many}</span>;
      })}
    </span>
  );
}

function Details({ gap: g }: { gap: Gap }) {
  const rows: Array<[string, string | undefined]> = [
    ['You answered', g.mine && `${g.mine}${g.sure ? ', and you were sure' : ''}`], ['The answer is', g.key],
    ['It broke at', g.broke], ['Why', g.why], ['You said', g.feel], ['Your doubt', g.doubt],
  ];
  return (
    <>
      <p>{g.kind === 'doubt' && !g.doubt ? 'Right, but not completely understood.' : g.kind === 'missed' && g.explain ? 'You could not explain all of it.' : `${GAP_LABEL[g.kind]}.`}</p>
      <dl>{rows.map(([name, text]) => text && <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
    </>
  );
}

export function GapsView() {
  const { log, topics, record } = useStudy();
  const [files, setFiles] = useState<Record<string, Topic>>({});
  const [questions, setQuestions] = useState<Record<string, OfficialQuestion>>({});
  const [about, setAbout] = useState(new Map<string, About>());
  const [failed, setFailed] = useState<string[]>([]);
  const [copied, setCopied] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const used = topics.filter((t) => log.some((e) => e.topic === t.id && ['answer', 'cause', 'doubt', 'status', 'understood'].includes(e.kind)));
  useEffect(() => {
    for (const t of used) {
      loadTopic(t.id).then((f) => setFiles((all) => ({ ...all, [t.id]: f }))).catch(() => setFailed((names) => [...new Set([...names, t.name])]));
    }
  }, [topics, used.length]);
  const shorts = shortAnswerPages(useTopicFiles());
  const fromPapers = log.some((e) => e.topic === PAPERS);
  useEffect(() => {
    if (!fromPapers) return;
    loadQuestions().then(setQuestions).catch(() => setFailed((names) => [...new Set([...names, 'the papers'])]));
    loadCoverage().then((c) => setAbout(new Map([
      ...c.lines.flatMap((l) => l.questions.map((q): [string, About] => [questionNumber(q.url), { ref: q.ref, url: q.url, topic: shortName(`${l.subject}: ${l.line}`) }])),
      ...c.aptitude.flatMap((l) => l.questions.map((q): [string, About] => [questionNumber(q.url), { ref: q.ref, url: q.url, topic: l.line }])),
    ]))).catch(() => setFailed((names) => [...new Set([...names, 'extra practice'])]));
  }, [fromPapers]);

  // A question answered from a paper may have been solved in a topic since then, so its newest result counts.
  const papers = topicState(log, PAPERS), newest = resultsByQuestion(log);
  papers.results = Object.fromEntries(Object.keys(papers.results).flatMap((n) => { const r = newest.get(n); return r ? [[n, r]] : []; }));
  const answered = Object.values(papers.results);
  const parts: Part[] = [
    ...used.filter((t) => files[t.id]).map((t) => {
      const state = topicState(log, t.id), steps = files[t.id].steps;
      return { id: t.id, name: t.name, summary: countsText(countSteps(steps, state.results)), gaps: topicGaps(steps, state), page: `#/topic/${t.id}/session/` };
    }),
    {
      id: PAPERS, name: 'Other past questions', summary: `Solved: ${answered.filter((r) => r === 'ok').length} of the ${answered.length} you tried.`,
      gaps: paperGaps(questions, papers, about).map((g) => ({ ...g, url: g.url && (shorts.get(g.step) ?? g.url) })), page: '#/question/',
    },
  ].filter((p) => p.gaps.length > 0);
  const all = parts.flatMap((p) => p.gaps);
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
  const text = gapText(today, parts);

  const folds = useFolds('gaps', (id) => id === parts[0]?.id);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied('Copied.');
    } catch {
      box.current?.closest('details')?.setAttribute('open', '');
      box.current?.select();
      setCopied(document.execCommand('copy') ? 'Copied.' : 'The text is selected. Press Ctrl+C to copy it.');
    }
  };
  return (
    <><NotesBar here="gaps" /><main className="page">
      <h1>My gaps</h1>
      {failed.length > 0 && <p role="alert" className="alert">These topics did not load, so their gaps are missing here: {failed.join(', ')}. Reload the page.</p>}
      {parts.length === 0 ? (
        <p className="big">Nothing is open yet. Missed questions, unsure answers, saved doubts and questions you don't fully understand collect here.</p>
      ) : (
        <>
          <div className="gap-sum"><strong>{all.length} open</strong><Chips gaps={all} /></div>
          <p>A gap closes by itself when you get it right, sure and without help. Once a week, copy the list and go through it.</p>
          <div className="row">
            <button className="btn go" onClick={() => void copy()}>Copy the list</button>
            <FoldAll ids={parts.map((p) => p.id)} folds={folds} what="topics" />
            <span role="status">{copied}</span>
          </div>
          {parts.map((p) => (
            <Fold key={p.id} id={p.id} folds={folds} title={<h2>{p.name}</h2>} side={<Chips gaps={p.gaps} />}>
              <p className="soft">{p.summary}</p>
              <ul>
                {p.gaps.map((g) => (
                  <li key={g.step}>
                    <details className="gap">
                      <summary><i className={`dot ${g.kind}`} title={GAP_LABEL[g.kind]} /><span><strong>{g.title}</strong>{g.about && <span className="soft">{g.about}</span>}</span></summary>
                      <div>
                        <Details gap={g} />
                        <div className="row">
                          <a className="btn small go" href={g.url ?? p.page + g.step} {...(g.url?.startsWith('http') && { target: '_blank', rel: 'noopener' })}>{g.explain ? 'Explain it again' : 'Try it again'}</a>
                          {g.doubt && (
                            <button className="btn small" onClick={() => void record({ kind: 'doubt', topic: p.id, step: g.step, attempt: crypto.randomUUID(), text: '' })}>My doubt is cleared</button>
                          )}
                          {g.feel && (
                            <button className="btn small" onClick={() => void record({ kind: 'understood', topic: p.id, step: g.step, attempt: crypto.randomUUID(), level: 0 })}>I understand it now</button>
                          )}
                        </div>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </Fold>
          ))}
          <details className="fold"><summary>See it as text</summary><div><textarea ref={box} readOnly rows={12} value={text} aria-label="Your gaps as text" /></div></details>
        </>
      )}
    </main></>
  );
}
