// The first screen: a real GATE paper, filled with what you have solved. Longer bars carry more marks.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadCoverage, loadTopic } from '../data/topics';
import type { AptitudeLine, Coverage } from '../domain/coverage';
import { countSteps, topicState, type Counts } from '../domain/log';
import { papersOf, QUESTIONS, standOf, topicsOf, type LineProgress, type Paper, type PaperTopic, type Stand } from '../domain/paper';
import { daysUntil, EXAM_DAY, shortName, studiedOnce } from '../domain/roadmap';
import type { Step, TopicEntry } from '../domain/topic';
import { useStudy } from '../useStudy';

interface Session { entry: TopicEntry; counts: Counts; started: boolean; finished: boolean; lastAt: string }

// How far each session is, read from the log.
function useSessions(): Session[] {
  const { topics, log } = useStudy();
  const [steps, setSteps] = useState<Record<string, Step[]>>({});
  useEffect(() => {
    for (const t of topics) loadTopic(t.id).then((file) => setSteps((s) => ({ ...s, [t.id]: file.steps }))).catch(() => undefined);
  }, [topics]);
  return topics.map((entry) => {
    const mine = log.filter((e) => e.topic === entry.id && e.kind === 'answer');
    const list = steps[entry.id] ?? [], results = topicState(log, entry.id).results;
    return {
      entry, started: mine.length > 0, lastAt: mine.at(-1)?.at ?? '',
      counts: list.length ? countSteps(list, results) : { explained: 0, toExplain: entry.explain, solved: 0, toSolve: entry.solve },
      finished: list.length > 0 && list.every((s) => results[s.id] === 'ok'),
    };
  });
}

const linesOf = (s: Session) => s.entry.lines.map((l) => `${s.entry.subject}: ${l}`);

function progressByLine(sessions: Session[]): Map<string, LineProgress> {
  const all = new Map<string, LineProgress>();
  for (const s of sessions) {
    for (const line of linesOf(s)) {
      const before = all.get(line);
      all.set(line, { started: s.started || Boolean(before?.started), finished: s.finished && before?.finished !== false });
    }
  }
  return all;
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const STAND: Record<Stand, string> = { new: 'not started', started: 'studied before or started', solved: 'solved' };
const KEYS: Array<[string, string]> = [['is-new', 'Not started'], ['is-started', 'Studied before, or started'], ['is-solved', 'Solved here'], ['is-trying', 'Trying it on']];

// How much a topic matters: a bar, with its number at the end. It has no track behind it, or it would look like progress.
// The longest bar takes 70% of the row, so the number always fits.
function Weight({ value, most, children }: { value: number; most: number; children: ReactNode }) {
  return <span className="weight"><i style={{ width: `${(value / most) * 70}%` }} /><b>{children}</b></span>;
}

export function RoadmapView() {
  const [coverage, setCoverage] = useState<Coverage | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadCoverage().then(setCoverage).catch(() => setFailed(true)); }, []);
  if (!coverage) return <main className="page"><p>{failed ? 'The roadmap did not load. Reload the page to try again.' : 'Loading the roadmap…'}</p></main>;
  return <PaperView coverage={coverage} />;
}

function PaperView({ coverage }: { coverage: Coverage }) {
  const sessions = useSessions();
  const papers = useMemo(() => papersOf(coverage), [coverage]);
  const topics = useMemo(() => topicsOf(coverage, papers), [coverage, papers]);
  const [at, setAt] = useState(() => papers.findIndex((p) => p.name === '2024 Set 1'));
  // Ticking a topic only shows what it would add. It is never saved and never counts as progress.
  const [trying, setTrying] = useState<string[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const toggle = (line: string) => { setTrying((all) => (all.includes(line) ? all.filter((x) => x !== line) : [...all, line])); setPicked(null); };

  const progress = progressByLine(sessions), paper = papers[at];
  const stands = (p: Paper) => p.questions.map((q) => q && standOf(q, progress.get(q.line), studiedOnce(q.line)));
  const solved = (p: Paper) => stands(p).filter((s) => s === 'solved').length;
  const withTrying = (p: Paper) => { const s = stands(p); return p.questions.filter((q, i) => q && (s[i] === 'solved' || trying.includes(q.line))).length; };
  const here = stands(paper), done = solved(paper), would = withTrying(paper), begun = here.filter((s) => s === 'started').length;
  // A topic leaves the list when all its questions in these papers are solved, or its sessions are finished and it was never asked here.
  const openLines = new Set(papers.flatMap((p) => { const s = stands(p); return p.questions.flatMap((q, i) => (q && s[i] !== 'solved' ? [q.line] : [])); }));
  const left = topics.filter((t) => openLines.has(t.line) || (!t.perPaper.some(Boolean) && !progress.get(t.line)?.finished));
  const days = daysUntil(EXAM_DAY, new Date());

  return (
    <main>
      <section className="paper-top">
        <div>
          {days > 0 && <span className="left">{count(days, 'day')} to 6 February</span>}
          <h1>GATE {paper.name}: {would > done ? `from ${done} to ${would}` : done} of {QUESTIONS} questions covered</h1>
          {begun > 0 && <p>{done > 0 && 'Another '}{count(begun, 'question')} {begun === 1 ? 'is' : 'are'} on topics you studied before or started here.</p>}
        </div>
        <div>
          <strong id="papers">Try another real paper</strong>
          <div className="papers-row" role="group" aria-labelledby="papers">
            {papers.map((p, i) => (
              <button key={p.name} aria-pressed={i === at} aria-label={`GATE ${p.name}, ${solved(p)} of ${QUESTIONS} covered`} title={`GATE ${p.name}`} onClick={() => { setAt(i); setPicked(null); }}>
                <i><b className="trying" style={{ height: `${(withTrying(p) / QUESTIONS) * 100}%` }} /><b style={{ height: `${(solved(p) / QUESTIONS) * 100}%` }} /></i>
                <span>'{String(p.year).slice(2)}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <div className="paper-body">
        <div>
          <div className="tile-keys">{KEYS.map(([style, name]) => <span key={style}><i className={style} />{name}</span>)}</div>
          <Tiles title="Questions 1 to 25, 1 mark each" from={0} to={25} {...{ paper, here, trying, picked }} onPick={setPicked} />
          <Tiles title="Questions 26 to 55, 2 marks each" from={25} to={QUESTIONS} {...{ paper, here, trying, picked }} onPick={setPicked} />
        </div>
        <div className="side">
          <Choose topics={left} most={Math.max(...topics.map((t) => t.marks))} paperIndex={at} trying={trying} gain={would - done} sessions={sessions} onToggle={toggle} />
          {picked !== null && paper.questions[picked] && (
            <Picked index={picked} paper={paper} stand={here[picked]!} topic={topics.find((t) => t.line === paper.questions[picked]!.line)!}
              progress={progress.get(paper.questions[picked]!.line)} paperIndex={at} trying={trying} sessions={sessions} onToggle={toggle} onClose={() => setPicked(null)} />
          )}
          <Sessions sessions={sessions} />
          <p className="soft">Covered means you solved the topic here, every step sure and without help, and that question is in it. It doesn't promise you would get it right in the exam. Only a timed mock shows that, so both 2025 papers and 2026 Set 2 stay locked.</p>
        </div>
      </div>
      <Aptitude lines={coverage.aptitude} />
    </main>
  );
}

interface TilesProps {
  title: string; from: number; to: number; paper: Paper; here: Array<Stand | null>;
  trying: string[]; picked: number | null; onPick: (index: number | null) => void;
}
function Tiles({ title, from, to, paper, here, trying, picked, onPick }: TilesProps) {
  const pickedLine = picked === null ? null : paper.questions[picked]?.line;
  return (
    <section>
      <h2>{title}</h2>
      <div className="tiles">
        {paper.questions.slice(from, to).map((q, k) => {
          const i = from + k;
          if (!q) return <div key={i}><strong>{i + 1}</strong><span>Not in the 2027 syllabus</span></div>;
          const stand = here[i]!, tryingOn = stand !== 'solved' && trying.includes(q.line);
          return (
            <button key={i} className={tryingOn ? 'is-trying' : `is-${stand}`} aria-pressed={q.line === pickedLine}
              aria-label={`Question ${i + 1}, ${shortName(q.line)}, ${tryingOn ? 'trying it on' : STAND[stand]}`} onClick={() => onPick(picked === i ? null : i)}>
              <strong>{i + 1}</strong><span>{shortName(q.line)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

const FIRST_ROWS = 6;

interface ChooseProps { topics: PaperTopic[]; most: number; paperIndex: number; trying: string[]; gain: number; sessions: Session[]; onToggle: (line: string) => void }
function Choose({ topics, most, paperIndex, trying, gain, sessions, onToggle }: ChooseProps) {
  const [subject, setSubject] = useState(''), [all, setAll] = useState(false);
  const fitting = topics.filter((t) => !subject || t.subject === subject);
  const rows = topics.filter((t) => (all ? fitting : fitting.slice(0, FIRST_ROWS)).includes(t) || trying.includes(t.line));
  const chosen = topics.filter((t) => trying.includes(t.line));
  const session = sessions.find((s) => !s.finished && linesOf(s).some((l) => trying.includes(l)));
  const subjects = [...new Set(topics.map((t) => t.subject))].sort();
  return (
    <section className="choose">
      <h2>{chosen.length ? `${chosen.length === 1 ? 'This topic adds' : `These ${chosen.length} topics add`} ${count(gain, 'question')}` : 'Choose what to learn next'}</h2>
      <p>{chosen.length ? 'The yellow in every paper above is what you would gain. It is only a preview.' : 'The longer the bar, the more marks a paper. Tick any topic and watch the paper fill up.'}</p>
      <label>Subject
        <select value={subject} onChange={(e) => { setSubject(e.target.value); setAll(false); }}>
          <option value="">All 12 subjects</option>
          {subjects.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <ul>
        {rows.map((t) => {
          const on = trying.includes(t.line), here = t.perPaper[paperIndex], ready = sessions.some((s) => !s.finished && linesOf(s).includes(t.line));
          return (
            <li key={t.line}>
              <button aria-pressed={on} onClick={() => onToggle(t.line)}>
                <i aria-hidden="true">{on && '✓'}</i>
                <span>
                  <strong>{shortName(t.line)}</strong>
                  <Weight value={t.marks} most={most}>{t.marks < 0.1 ? 'under 0.1' : t.marks.toFixed(1)} marks</Weight>
                  {here ? `${count(here, 'question')} here` : 'not in this paper'}{ready ? ', session ready' : studiedOnce(t.line) ? ', studied before' : ''}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {fitting.length > FIRST_ROWS && <button className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${fitting.length} topics`}</button>}
      {session ? <a className="btn" href={`#/topic/${session.entry.id}`}>{session.started ? 'Continue' : 'Start'} {session.entry.name.toLowerCase()}</a>
        : chosen.length > 0 && <p><strong>There is no session for {chosen.length === 1 ? shortName(chosen[0].line) : 'these'} yet.</strong> Ask Claude for one in your project.</p>}
    </section>
  );
}

interface PickedProps {
  index: number; paper: Paper; stand: Stand; topic: PaperTopic; progress?: LineProgress; paperIndex: number;
  trying: string[]; sessions: Session[]; onToggle: (line: string) => void; onClose: () => void;
}
function Picked({ index, paper, stand, topic: t, progress, paperIndex, trying, sessions, onToggle, onClose }: PickedProps) {
  const session = sessions.find((s) => linesOf(s).includes(t.line));
  const inSession = ['full', 'short'].includes(paper.questions[index]!.status);
  let text = 'You have not started it.';
  if (stand === 'solved') text = 'You solved it here.';
  else if (progress?.finished) text = 'You finished its session, but this question needs a part that is not made yet.';
  else if (progress?.started) text = 'You have started it here.';
  else if (stand === 'started') text = 'You studied it before.';
  return (
    <section className="picked-topic" aria-label="The question you picked">
      <div><span>Question {index + 1}, {t.subject}</span><h2>{shortName(t.line)}</h2></div>
      <p>{count(t.perPaper[paperIndex], 'question')} in this paper and {t.perPaper.reduce((a, b) => a + b, 0)} across all {t.perPaper.length}. {text}{session && !inSession && !progress?.finished && ' This very question is not in the session yet.'}</p>
      <div className="row">
        {session && <a className="btn small go" href={`#/topic/${session.entry.id}`}>Open {session.entry.name.toLowerCase()}</a>}
        {stand !== 'solved' && <button className="btn small" onClick={() => onToggle(t.line)}>{trying.includes(t.line) ? 'Take it out' : 'Try it on this paper'}</button>}
        <button className="btn small" onClick={onClose}>Close</button>
      </div>
    </section>
  );
}

// What you can open now, the one you used last on top.
function Sessions({ sessions }: { sessions: Session[] }) {
  const order = [...sessions].sort((a, b) => Number(a.finished) - Number(b.finished) || b.lastAt.localeCompare(a.lastAt));
  return (
    <section className="sessions">
      <h2>Your sessions</h2>
      <ul>
        {order.map((s) => (
          <li key={s.entry.id}>
            <a href={`#/topic/${s.entry.id}`}>
              <span><strong>{s.entry.name}</strong><span className="soft">Explained {s.counts.explained} of {s.counts.toExplain}, solved {s.counts.solved} of {s.counts.toSolve}</span></span>
              <span>{s.finished ? 'Open' : s.started ? 'Continue' : 'Start'}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Aptitude({ lines }: { lines: AptitudeLine[] }) {
  const paper = (l: AptitudeLine) => l.questions.filter((q) => q.kind === 'paper').length;
  const rows = [...lines].sort((a, b) => paper(b) - paper(a));
  const locked = lines.flatMap((l) => l.questions).filter((q) => q.kind === 'locked').length;
  const figures: Array<[number, string]> = [[15, 'marks'], [lines.reduce((n, l) => n + paper(l), 0), 'to practise'], [locked, 'locked in mocks']];
  return (
    <section className="apart">
      <div className="apart-top">
        <div>
          <h2>Aptitude</h2>
          <p>GATE CSE questions from 2015 to 2026. Kept apart from the {QUESTIONS} technical questions above.</p>
        </div>
        <ul>{figures.map(([n, name]) => <li key={name}><strong>{n}</strong> {name}</li>)}</ul>
      </div>
      <ul className="apart-rows">
        {rows.map((l) => (
          <li key={l.line}>
            <div><h3>{l.line}</h3><p>Most often: {l.often.join(', ')}</p></div>
            <Weight value={paper(l)} most={paper(rows[0])}>{count(paper(l), 'question')}</Weight>
            <a className="btn small" href={`#/coverage/${l.line}`} aria-label={`See the questions, ${l.line}`}>See questions</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
