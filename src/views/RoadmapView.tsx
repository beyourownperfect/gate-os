// The first screen: a real GATE paper, filled with what you have solved. Longer bars carry more marks.
import { useEffect, useMemo, useState } from 'react';
import { loadCoverage } from '../data/topics';
import type { AptitudeLine, Coverage } from '../domain/coverage';
import { resultsByQuestion, type Result } from '../domain/log';
import { LOCKED_PAPERS, pageOf, papersOf, QUESTIONS, topicsOf, type Paper } from '../domain/paper';
import { daysUntil, EXAM_DAY, shortName } from '../domain/roadmap';
import { questionNumber } from '../domain/topic';
import { AptitudeArt, SeriesBorder } from '../components/AptitudeArt';
import { StartHere, type Opening } from '../components/StartHere';
import { Weight } from '../components/Weight';
import { STATUS, StatusDot, StatusMenu, statusName } from '../components/StatusMenu';
import { useStudy } from '../useStudy';
import { linesOf, useSessions } from '../useSessions';

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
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
  const [locked, setLocked] = useState('');
  const { log } = useStudy(), results = useMemo(() => resultsByQuestion(log), [log]);
  const paper = papers[at];
  const isSolved = (q: { url: string }) => results.get(questionNumber(q.url)) === 'ok';
  const solved = (p: Paper) => p.questions.filter((q) => q && isSolved(q)).length;
  // A topic leaves the list when all its questions in these papers are solved, or its sessions are finished and it was never asked here.
  const openLines = new Set(papers.flatMap((p) => p.questions.flatMap((q) => (q && !isSolved(q) ? [q.line] : []))));
  const left = topics.filter((t) => openLines.has(t.line) || (!t.perPaper.some(Boolean) && !sessions.some((x) => x.finished && linesOf(x).includes(t.line))));
  useEffect(() => {
    if (last) document.querySelector(`[data-question="${last.index}"]`)?.scrollIntoView({ block: 'center' });
  }, []);
  const tiles = { paper, pages, results, onOpen: (index: number) => { last = { paper: paper.name, index }; } };
  // A topic with concept notes opens them. Any other topic opens its newest question that you have not solved.
  const opening = (line: string): Opening => {
    const session = sessions.find((x) => !x.finished && linesOf(x).includes(line));
    if (session) return { href: `#/topic/${session.entry.id}`, word: session.started ? 'Continue' : 'Start' };
    const next = [...papers].reverse().flatMap((p) => p.questions).find((q) => q?.line === line && !isSolved(q));
    return { href: next ? pageOf(next, pages) : '#/syllabus', word: 'Solve' };
  };
  const place = (line: string) => topics.findIndex((t) => t.line === line);
  const notes = sessions.map((x) => ({ id: x.entry.id, name: x.entry.name, line: linesOf(x)[0] })).sort((a, b) => place(a.line) - place(b.line));
  const days = daysUntil(EXAM_DAY, new Date());

  return (
    <main className="roadmap">
      <section className="paper-top">
        <div>
          <strong id="papers">Choose a paper</strong>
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
                <button key={name} aria-pressed={!locked && i === at} aria-label={`GATE ${name}, ${solved(p)} of ${QUESTIONS} solved`} title={`GATE ${name}`} onClick={() => { setAt(i); setLocked(''); }}>
                  <i><b style={{ height: `${(solved(p) / QUESTIONS) * 100}%` }} /></i>{year}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          {days > 0 && <span className="left">{count(days, 'day')} to 6 February</span>}
          <h1>{locked ? `GATE ${locked} is locked` : `GATE ${paper.name}: ${solved(paper)} of ${QUESTIONS} solved`}</h1>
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
              <div className="tile-keys">{STATUS.map(([status, , name]) => <span key={status}><StatusDot status={status} />{name}</span>)}<span className="soft">Click a question to solve it, or its circle to change the status.</span></div>
              <Tiles title="Questions 1 to 25, 1 mark each" from={0} to={25} {...tiles} />
              <Tiles title="Questions 26 to 55, 2 marks each" from={25} to={QUESTIONS} {...tiles} />
            </>
          )}
        </div>
        <div className="side">
          <StartHere topics={left} papers={papers.length} opening={opening} notes={notes} />
          <p className="soft">Solved means your last answer was right and sure, or you marked it yourself. Only a timed mock shows what you would score.</p>
        </div>
      </div>
      <Aptitude lines={coverage.aptitude} />
    </main>
  );
}

const Lock = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7Zm2 0h4V5a2 2 0 0 0-4 0Z" /></svg>;

interface TilesProps {
  title: string; from: number; to: number; paper: Paper;
  pages: Map<string, string>; results: Map<string, Result>; onOpen: (index: number) => void;
}
function Tiles({ title, from, to, paper, pages, results, onOpen }: TilesProps) {
  return (
    <section>
      <h2>{title}</h2>
      <div className="tiles">
        {paper.questions.slice(from, to).map((q, k) => {
          const i = from + k;
          if (!q) return <div key={i} className="tile"><strong>{i + 1}</strong><span>Not in the 2027 syllabus</span></div>;
          const number = questionNumber(q.url), result = results.get(number), page = pageOf(q, pages);
          return (
            <div key={i} className={`tile is-${result ?? 'new'}`}>
              <a href={page} data-question={i} onClick={() => onOpen(i)} aria-label={`Question ${i + 1}, ${shortName(q.line)}, ${statusName(result)}`}>
                <strong>{i + 1}</strong><span>{shortName(q.line)}</span>
              </a>
              <StatusMenu number={number} name={`Question ${i + 1}`} page={page} result={result} />
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Aptitude({ lines }: { lines: AptitudeLine[] }) {
  const paper = (l: AptitudeLine) => l.questions.filter((q) => q.kind === 'paper').length;
  const rows = [...lines].sort((a, b) => paper(b) - paper(a));
  const locked = lines.flatMap((l) => l.questions).filter((q) => q.kind === 'locked').length;
  const figures: Array<[number, string]> = [[15, 'marks'], [lines.reduce((n, l) => n + paper(l), 0), 'to practise'], [locked, 'locked in mocks']];
  return (
    <section className="apart"><div className="apart-frame">
      <SeriesBorder />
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
            <AptitudeArt line={l.line} />
            <div><h3>{l.line}</h3><p>Most often: {l.often.join(', ')}</p></div>
            <Weight value={paper(l)} most={paper(rows[0])}>{count(paper(l), 'question')}</Weight>
            <a className="btn small" href={`#/syllabus/${l.line}`} aria-label={`See the questions, ${l.line}`}>See questions</a>
          </li>
        ))}
      </ul>
    </div></section>
  );
}
