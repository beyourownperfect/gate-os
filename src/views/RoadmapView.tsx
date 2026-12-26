// The first screen: a real GATE paper, filled with what you have solved. Longer bars carry more marks.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadCoverage, loadTopic } from '../data/topics';
import type { AptitudeLine, Coverage } from '../domain/coverage';
import { answersByQuestion, countSteps, grade, topicState, type Counts } from '../domain/log';
import { LOCKED_PAPERS, pageOf, papersOf, QUESTIONS, questionPages, standOf, topicsOf, type LineProgress, type Paper, type PaperTopic, type Stand } from '../domain/paper';
import { daysUntil, EXAM_DAY, shortName, studiedOnce } from '../domain/roadmap';
import { questionNumber, type Step, type TopicEntry } from '../domain/topic';
import { useStudy } from '../useStudy';

interface Session { entry: TopicEntry; counts: Counts; started: boolean; finished: boolean; lastAt: string }

// How far each session is, read from the log.
function useSessions(): { sessions: Session[]; pages: Map<string, string> } {
  const { topics, log } = useStudy();
  const [steps, setSteps] = useState<Record<string, Step[]>>({});
  useEffect(() => {
    for (const t of topics) loadTopic(t.id).then((file) => setSteps((s) => ({ ...s, [t.id]: file.steps }))).catch(() => undefined);
  }, [topics]);
  const pages = useMemo(() => questionPages(steps), [steps]);
  const sessions = topics.map((entry) => {
    const mine = log.filter((e) => e.topic === entry.id && e.kind === 'answer');
    const list = steps[entry.id] ?? [], results = topicState(log, entry.id).results;
    return {
      entry, started: mine.length > 0, lastAt: mine.at(-1)?.at ?? '',
      counts: list.length ? countSteps(list, results) : { explained: 0, toExplain: entry.explain, solved: 0, toSolve: entry.solve },
      finished: list.length > 0 && list.every((s) => results[s.id] === 'ok'),
    };
  });
  return { sessions, pages };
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

// The question you opened last, so that coming back shows the same paper at the same place.
let last: { paper: string; index: number } | null = null;

function PaperView({ coverage }: { coverage: Coverage }) {
  const { sessions, pages } = useSessions();
  const papers = useMemo(() => papersOf(coverage), [coverage]);
  const topics = useMemo(() => topicsOf(coverage, papers), [coverage, papers]);
  const [at, setAt] = useState(() => papers.findIndex((p) => p.name === (last?.paper ?? '2024 Set 1')));
  // Ticking a topic only shows what it would add. It is never saved and never counts as progress.
  const [trying, setTrying] = useState<string[]>([]);
  const [locked, setLocked] = useState('');
  const answers = answersByQuestion(useStudy().log);
  const toggle = (line: string) => { setTrying((all) => (all.includes(line) ? all.filter((x) => x !== line) : [...all, line])) };

  const progress = progressByLine(sessions), paper = papers[at];
  const stands = (p: Paper) => p.questions.map((q) => q && standOf(q, progress.get(q.line), studiedOnce(q.line)));
  const solved = (p: Paper) => stands(p).filter((s) => s === 'solved').length;
  const withTrying = (p: Paper) => { const s = stands(p); return p.questions.filter((q, i) => q && (s[i] === 'solved' || trying.includes(q.line))).length; };
  const here = stands(paper), done = solved(paper), would = withTrying(paper), begun = here.filter((s) => s === 'started').length;
  // A topic leaves the list when all its questions in these papers are solved, or its sessions are finished and it was never asked here.
  const openLines = new Set(papers.flatMap((p) => { const s = stands(p); return p.questions.flatMap((q, i) => (q && s[i] !== 'solved' ? [q.line] : [])); }));
  const left = topics.filter((t) => openLines.has(t.line) || (!t.perPaper.some(Boolean) && !progress.get(t.line)?.finished));
  useEffect(() => {
    if (last) document.querySelector(`[data-question="${last.index}"]`)?.scrollIntoView({ block: 'center' });
  }, []);
  const tiles = { paper, here, trying, pages, answers, onOpen: (index: number) => { last = { paper: paper.name, index }; } };
  const days = daysUntil(EXAM_DAY, new Date());

  return (
    <main>
      <section className="paper-top">
        <div>
          {days > 0 && <span className="left">{count(days, 'day')} to 6 February</span>}
          <h1>{locked ? `GATE ${locked} is locked` : `GATE ${paper.name}: ${would > done ? `from ${done} to ${would}` : done} of ${QUESTIONS} questions covered`}</h1>
          {!locked && begun > 0 && <p>{done > 0 && 'Another '}{count(begun, 'question')} {begun === 1 ? 'is' : 'are'} on topics you studied before or started here.</p>}
        </div>
        <div>
          <strong id="papers">Try another real paper</strong>
          <div className="papers-row" role="group" aria-labelledby="papers">
            {[...papers.map((p) => p.name), ...LOCKED_PAPERS].sort().map((name) => {
              const i = papers.findIndex((p) => p.name === name), p = papers[i], year = <span>'{name.slice(2, 4)}</span>;
              if (!p) {
                return (
                  <button key={name} className="locked" aria-pressed={name === locked} aria-label={`GATE ${name}, locked for a mock`} title={`GATE ${name}, locked for a mock`} onClick={() => setLocked(name)}>
                    <i><Lock /></i>{year}
                  </button>
                );
              }
              return (
                <button key={name} aria-pressed={!locked && i === at} aria-label={`GATE ${name}, ${solved(p)} of ${QUESTIONS} covered`} title={`GATE ${name}`} onClick={() => { setAt(i); setLocked(''); }}>
                  <i><b className="trying" style={{ height: `${(withTrying(p) / QUESTIONS) * 100}%` }} /><b style={{ height: `${(solved(p) / QUESTIONS) * 100}%` }} /></i>{year}
                </button>
              );
            })}
          </div>
        </div>
      </section>
      <div className="paper-body">
        <div>
          {locked ? (
            <section className="locked-paper">
              <h2>This paper waits for a mock</h2>
              <p>It stays unseen until you take it as a timed mock, from 24 January. A paper is unseen only once, and that score is the honest one.</p>
              <div className="row"><button className="btn small" onClick={() => setLocked('')}>Back to GATE {paper.name}</button></div>
            </section>
          ) : (
            <>
              <div className="tile-keys">{KEYS.map(([style, name]) => <span key={style}><i className={style} />{name}</span>)}<span><b className="answered ok">✓</b>Right and sure</span><span><b className="answered">?</b>Right, not sure</span><span><b className="answered gap">✗</b>Missed</span></div>
              <p className="soft">Click any question to solve it.</p>
              <Tiles title="Questions 1 to 25, 1 mark each" from={0} to={25} {...tiles} />
              <Tiles title="Questions 26 to 55, 2 marks each" from={25} to={QUESTIONS} {...tiles} />
            </>
          )}
        </div>
        <div className="side">
          <Choose topics={left} most={Math.max(...topics.map((t) => t.marks))} paperIndex={at} trying={trying} gain={would - done} sessions={sessions} onToggle={toggle} />
          <Sessions sessions={sessions} />
          <p className="soft">Covered means you solved the topic here, every step sure and without help, and that question is in it. It doesn't promise you would get it right in the exam. Only a timed mock shows that. A tick on a question is one right answer, not proof.</p>
        </div>
      </div>
      <Aptitude lines={coverage.aptitude} />
    </main>
  );
}

const Lock = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7Zm2 0h4V5a2 2 0 0 0-4 0Z" /></svg>;

// What your latest answer to a question was, wherever you gave it.
const ANSWERED = { ok: ['✓', 'ok', 'right and sure'], again: ['?', '', 'right, but not sure or with help'], gap: ['✗', 'gap', 'missed'] };

interface TilesProps {
  title: string; from: number; to: number; paper: Paper; here: Array<Stand | null>; trying: string[];
  pages: Map<string, string>; answers: ReturnType<typeof answersByQuestion>; onOpen: (index: number) => void;
}
function Tiles({ title, from, to, paper, here, trying, pages, answers, onOpen }: TilesProps) {
  return (
    <section>
      <h2>{title}</h2>
      <div className="tiles">
        {paper.questions.slice(from, to).map((q, k) => {
          const i = from + k;
          if (!q) return <div key={i}><strong>{i + 1}</strong><span>Not in the 2027 syllabus</span></div>;
          const stand = here[i]!, tryingOn = stand !== 'solved' && trying.includes(q.line), answer = answers.get(questionNumber(q.url));
          const [sign, style, said] = answer ? ANSWERED[grade(answer)] : [];
          return (
            <a key={i} href={pageOf(q, pages)} className={tryingOn ? 'is-trying' : `is-${stand}`} data-question={i} onClick={() => onOpen(i)}
              aria-label={`Question ${i + 1}, ${shortName(q.line)}, ${tryingOn ? 'trying it on' : STAND[stand]}${said ? `. Your last answer: ${said}` : ''}`}>
              <strong>{i + 1}</strong><span>{shortName(q.line)}</span>{sign && <b className={`answered ${style}`}>{sign}</b>}
            </a>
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
