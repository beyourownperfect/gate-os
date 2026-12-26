// Everything still open, one block for each topic. Copy it once a week and send it in one message.
import { useEffect, useRef, useState } from 'react';
import { loadCoverage, loadQuestions, loadTopic } from '../data/topics';
import { countsText, GAP_LABEL, gapText, paperGaps, topicGaps, type Gap, type GapKind } from '../domain/gaps';
import { countSteps, topicState } from '../domain/log';
import { PAPERS, type OfficialQuestion } from '../domain/officialAnswer';
import { shortName } from '../domain/roadmap';
import { questionNumber, type Topic } from '../domain/topic';
import { useStudy } from '../useStudy';

interface Part { id: string; name: string; summary: string; gaps: Gap[]; page: string }

// What you opened stays open when you come back from a question. On the first visit, the first topic is open.
let opened: Set<string> | null = null;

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
    ['It broke at', g.broke], ['Why', g.why], ['Your doubt', g.doubt],
  ];
  return (
    <>
      <p>{g.kind === 'missed' && g.explain ? 'You could not explain all of it.' : `${GAP_LABEL[g.kind]}.`}</p>
      <dl>{rows.map(([name, text]) => text && <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
    </>
  );
}

export function GapsView() {
  const { log, topics, record } = useStudy();
  const [files, setFiles] = useState<Record<string, Topic>>({});
  const [questions, setQuestions] = useState<Record<string, OfficialQuestion>>({});
  const [about, setAbout] = useState(new Map<string, string>());
  const [failed, setFailed] = useState<string[]>([]);
  const [copied, setCopied] = useState('');
  const [, redraw] = useState(0);
  const box = useRef<HTMLTextAreaElement>(null);
  const used = topics.filter((t) => log.some((e) => e.topic === t.id && ['answer', 'cause', 'doubt'].includes(e.kind)));
  useEffect(() => {
    for (const t of used) {
      loadTopic(t.id).then((f) => setFiles((all) => ({ ...all, [t.id]: f }))).catch(() => setFailed((names) => [...new Set([...names, t.name])]));
    }
  }, [topics, used.length]);
  const fromPapers = log.some((e) => e.topic === PAPERS);
  useEffect(() => {
    if (!fromPapers) return;
    loadQuestions().then(setQuestions).catch(() => setFailed((names) => [...new Set([...names, 'the papers'])]));
    // Without this file, only the topic names are missing from the list.
    loadCoverage().then((c) => setAbout(new Map(c.lines.flatMap((l) => l.questions.map((q): [string, string] => [questionNumber(q.url), shortName(`${l.subject}: ${l.line}`)]))))).catch(() => undefined);
  }, [fromPapers]);

  const papers = topicState(log, PAPERS), answered = Object.values(papers.results);
  const parts: Part[] = [
    ...used.filter((t) => files[t.id]).map((t) => {
      const state = topicState(log, t.id), steps = files[t.id].steps;
      return { id: t.id, name: t.name, summary: countsText(countSteps(steps, state.results)), gaps: topicGaps(steps, state), page: `#/topic/${t.id}/session/` };
    }),
    {
      id: PAPERS, name: 'Questions from the papers', summary: `Right, sure and without help: ${answered.filter((r) => r === 'ok').length} of the ${answered.length} answered.`,
      gaps: paperGaps(questions, papers, about), page: '#/question/',
    },
  ].filter((p) => p.gaps.length > 0);
  const all = parts.flatMap((p) => p.gaps);
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
  const text = gapText(today, parts);

  const isOpen = (id: string) => (opened ? opened.has(id) : id === parts[0]?.id);
  const setOpen = (id: string, open: boolean) => {
    if (isOpen(id) === open) return;
    opened ??= new Set(parts[0] ? [parts[0].id] : []);
    if (open) opened.add(id); else opened.delete(id);
    redraw((n) => n + 1);
  };
  const allOpen = parts.every((p) => isOpen(p.id));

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
    <main className="page">
      <h1>My gaps</h1>
      {failed.length > 0 && <p role="alert" className="alert">These topics did not load, so their gaps are missing here: {failed.join(', ')}. Reload the page.</p>}
      {parts.length === 0 ? (
        <p className="big">Nothing is open yet. Missed questions, unsure answers and saved doubts collect here.</p>
      ) : (
        <>
          <div className="gap-sum"><strong>{all.length} open</strong><Chips gaps={all} /></div>
          <p>A gap closes by itself when you get it right, sure and without help. Once a week, copy the list and go through it.</p>
          <div className="row">
            <button className="btn go" onClick={() => void copy()}>Copy the list</button>
            {parts.length > 1 && <button className="btn" onClick={() => { opened = new Set(allOpen ? [] : parts.map((p) => p.id)); redraw((n) => n + 1); }}>{allOpen ? 'Close all topics' : 'Open all topics'}</button>}
            <span role="status">{copied}</span>
          </div>
          {parts.map((p) => (
            <details key={p.id} className="gap-topic" open={isOpen(p.id)} onToggle={(e) => { if (e.target === e.currentTarget) setOpen(p.id, e.currentTarget.open); }}>
              <summary><h2>{p.name}</h2><Chips gaps={p.gaps} /></summary>
              <p className="soft">{p.summary}</p>
              <ul>
                {p.gaps.map((g) => (
                  <li key={g.step}>
                    <details className="gap">
                      <summary><i className={`dot ${g.kind}`} title={GAP_LABEL[g.kind]} /><span><strong>{g.title}</strong>{g.about && <span className="soft">{g.about}</span>}</span></summary>
                      <div>
                        <Details gap={g} />
                        <div className="row">
                          <a className="btn small go" href={p.page + g.step}>{g.explain ? 'Explain it again' : 'Try it again'}</a>
                          {g.doubt && (
                            <button className="btn small" onClick={() => void record({ kind: 'doubt', topic: p.id, step: g.step, attempt: crypto.randomUUID(), text: '' })}>My doubt is cleared</button>
                          )}
                        </div>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </details>
          ))}
          <details className="fold"><summary>See it as text</summary><div><textarea ref={box} readOnly rows={12} value={text} aria-label="Your gaps as text" /></div></details>
        </>
      )}
    </main>
  );
}
