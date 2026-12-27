// The whole 2027 syllabus: every line with its past questions, and how you did on them.
import { useEffect, useMemo, useState } from 'react';
import { shortName } from '../domain/roadmap';
import { StatusMenu } from '../components/StatusMenu';
import { Weight } from '../components/Weight';
import { Fold, FoldAll, useFolds } from '../components/Folds';
import { loadCoverage, loadQuestions, loadSolved } from '../data/topics';
import type { AptitudeLine, AptitudeQuestion, Coverage, CoverageLine, CoverageQuestion } from '../domain/coverage';
import { resultsByQuestion, type Result } from '../domain/log';
import type { OfficialQuestion } from '../domain/officialAnswer';
import { LINE_NOT_NAMED, pageOf, papersOf, questionPages, shortAnswerPages, topicsOf } from '../domain/paper';
import { questionNumber } from '../domain/topic';
import { useStudy } from '../useStudy';
import { linesOf, useSessions, type Session } from '../useSessions';
import { useTopicFiles } from '../useTopicSteps';

interface Shared {
  results: Map<string, Result>; pages: Map<string, string>; shorts: Map<string, string>; questions: Record<string, OfficialQuestion>;
  solved: Set<string>; // paper questions with a full solution of their own
  marks: Map<string, number>; most: number; // what each line brings in one paper on average
  sessions: Session[]; show: Show;
}

type Show = 'all' | 'open' | 'gap' | 'again';
const SHOW: Array<[Show, string]> = [['all', 'All questions'], ['open', 'Not solved yet'], ['gap', 'My mistakes'], ['again', 'Not sure']];
const fits = (show: Show, r: Result | undefined) => show === 'all' || (show === 'open' ? r !== 'ok' : r === show);

// A question on GATE Overflow. Opening it counts as having seen it.
function Outside({ q }: { q: { ref: string; url: string } }) {
  const { record } = useStudy();
  const opened = () => void record({ kind: 'opened', topic: 'coverage', step: '', attempt: crypto.randomUUID(), question: questionNumber(q.url) });
  return <a href={q.url} target="_blank" rel="noopener" onClick={opened}>{q.ref}</a>;
}

const isHere = (q: CoverageQuestion, { pages, questions }: Shared) => !q.locked && (pages.has(questionNumber(q.url)) || questionNumber(q.url) in questions);

// How you did on the questions of some lines.
function score(lines: CoverageLine[], shared: Shared) {
  const here = lines.flatMap((l) => l.questions).filter((q) => isHere(q, shared)), n = { ok: 0, again: 0, gap: 0 };
  for (const q of here) {
    const r = shared.results.get(questionNumber(q.url));
    if (r) n[r]++;
  }
  return { ...n, all: here.length };
}

// The newest question of this line that is still to solve.
const nextIn = (line: CoverageLine, shared: Shared) => line.questions.find((q) => isHere(q, shared) && shared.results.get(questionNumber(q.url)) !== 'ok');

function Line({ line, shared, found }: { line: CoverageLine; shared: Shared; found: boolean }) {
  const { results, pages, shorts, show } = shared, name = `${line.subject}: ${line.line}`, marks = shared.marks.get(name) ?? 0;
  const notes = shared.sessions.filter((s) => linesOf(s).includes(name)), next = nextIn(line, shared);
  const [open, setOpen] = useState(false);
  const here = line.questions.filter((q) => isHere(q, shared)), short = line.questions.filter((q) => !isHere(q, shared) && shorts.has(questionNumber(q.url)));
  const outside = line.questions.filter((q) => !isHere(q, shared) && !short.includes(q) && !q.locked && q.status !== 'dropped');
  const locked = line.questions.filter((q) => q.locked).length;
  const { ok, again, gap } = score([line], shared);
  return (
    <details className="coverage-line" open={found || undefined} onToggle={(e) => { if (e.target === e.currentTarget) setOpen(e.currentTarget.open); }}>
      <summary>
        <span><strong>{line.line}</strong><Weight value={marks} most={shared.most}>{marks < 0.1 ? 'under 0.1' : marks.toFixed(1)} marks a paper</Weight></span>
        <span className="meter" aria-hidden="true">
          <i className="full" style={{ flexGrow: ok }} /><i className="unsure" style={{ flexGrow: again }} /><i className="missing" style={{ flexGrow: gap }} /><i className="extra" style={{ flexGrow: here.length - ok - again - gap || (here.length ? 0 : 1) }} />
        </span>
        <span>{here.length ? `${ok} of ${here.length} solved` : 'No question to solve here'}</span>
      </summary>
      {open && (
        <>
          {(next || notes.length > 0) && (
            <div className="line-tools">
              {next && <a className="btn small go" href={pageOf(next, pages)}>Solve the next one</a>}
              {notes.map((s) => <a key={s.entry.id} href={`#/topic/${s.entry.id}`}>Concept notes: {s.entry.name}</a>)}
            </div>
          )}
          <ul>{here.filter((q) => fits(show, results.get(questionNumber(q.url)))).map((q) => {
            const number = questionNumber(q.url), page = pageOf(q, pages);
            return <li key={q.id}><a href={pageOf(q, pages)}>{q.ref}</a>
              <span className="line-side">{(pages.has(number) || shared.solved.has(number)) && <span className="soft">Full solution</span>}<StatusMenu number={number} name={q.ref} page={page} result={results.get(number)} /></span></li>;
          })}{show === 'all' && short.map((q) => <li key={q.id}><a href={shorts.get(questionNumber(q.url))}>{q.ref}</a><span className="soft">Short answer</span></li>)}</ul>
          {show === 'all' && locked > 0 && <p className="soft">{locked} more {locked === 1 ? 'is' : 'are'} in the papers kept for your mocks.</p>}
          {show === 'all' && outside.length > 0 && (
            <details className="fold"><summary>Extra practice: {outside.length} older or from other papers</summary><div>
              <p className="soft">These open on GATE Overflow.</p><ul>{outside.map((q) => <li key={q.id}><Outside q={q} /></li>)}</ul>
            </div></details>
          )}
        </>
      )}
    </details>
  );
}

const KIND = { paper: 'GATE CSE', locked: 'Kept for a mock', extra: 'Another paper, extra practice' };

function Aptitude({ lines, wanted }: { lines: AptitudeLine[]; wanted?: string }) {
  const count = (kind: AptitudeQuestion['kind']) => lines.flatMap((l) => l.questions).filter((q) => q.kind === kind).length;
  return (
    <>
      <p>2015 to 2026: {count('paper')} questions from GATE CSE papers and {count('extra')} from other papers. They open on GATE Overflow. {count('locked')} more wait for your mocks.</p>
      {lines.map((l) => (
        <details key={l.line} id={l.line} className="coverage-line" open={l.line === wanted}>
          <summary><strong>{l.line}</strong><span className="soft">{l.questions.length} questions</span></summary>
          <ul>{l.questions.map((q) => <li key={q.id}>{q.kind === 'locked' ? <span>{q.ref}</span> : <Outside q={q} />}<span className="soft">{KIND[q.kind]}</span></li>)}</ul>
        </details>
      ))}
    </>
  );
}

const APTITUDE = 'Aptitude';

export function SyllabusView({ wanted }: { wanted?: string }) {
  const { log } = useStudy(), files = useTopicFiles();
  const [data, setData] = useState<[Coverage, Record<string, OfficialQuestion>, string[]] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { Promise.all([loadCoverage(), loadQuestions(), loadSolved()]).then(setData).catch(() => setFailed(true)); }, []);
  // The first screen links to one aptitude list, for example #/syllabus/Verbal aptitude
  useEffect(() => { if (data && wanted) document.getElementById(wanted)?.scrollIntoView(); }, [data, wanted]);
  const pages = useMemo(() => questionPages(Object.fromEntries(Object.entries(files).map(([id, f]) => [id, f.steps]))), [files]), shorts = useMemo(() => shortAnswerPages(files), [files]);
  const results = useMemo(() => resultsByQuestion(log), [log]);
  const { sessions } = useSessions();
  const topics = useMemo(() => (data ? topicsOf(data[0], papersOf(data[0])) : []), [data]);
  const [show, setShow] = useState<Show>('all'), [words, setWords] = useState('');
  const folds = useFolds('syllabus', (id) => id === APTITUDE && Boolean(wanted));
  // The link to one aptitude list opens its header too.
  useEffect(() => { if (wanted) folds.set([APTITUDE], true); }, [wanted]);
  if (!data) return <main className="page"><p>{failed ? 'The syllabus did not load. Reload the page to try again.' : 'Loading…'}</p></main>;
  const [coverage, questions, solved] = data;
  const marks = new Map(topics.map((t) => [t.line, t.marks])), weight = (l: CoverageLine) => marks.get(`${l.subject}: ${l.line}`) ?? 0;
  const shared: Shared = { results, pages, shorts, questions, solved: new Set(solved), marks, most: topics[0].marks, sessions, show };
  // Searching or filtering shows only what fits, already open.
  const looking = words.trim().toLowerCase(), found = Boolean(looking) || show !== 'all';
  const all = coverage.lines.filter((l) => l.line !== LINE_NOT_NAMED).sort((a, b) => weight(b) - weight(a));
  const lines = all.filter((l) => `${l.subject} ${l.line} ${shortName(`${l.subject}: ${l.line}`)}`.toLowerCase().includes(looking)
    && (show === 'all' || l.questions.some((q) => isHere(q, shared) && fits(show, results.get(questionNumber(q.url))))));
  const total = (name: string) => all.filter((l) => l.subject === name).reduce((sum, l) => sum + weight(l), 0);
  const subjects = [...new Set(lines.map((l) => l.subject))].sort((a, b) => total(b) - total(a)), whole = score(all, shared);
  return (
    <main className="page">
      <h1>Syllabus</h1>
      <p className="big">Every topic of GATE 2027 CS, the ones with the most marks first. You solved {whole.ok} of {whole.all} past questions.</p>
      <div className="finder">
        <label>Find a topic<input type="search" value={words} placeholder="For example, heaps" onChange={(e) => setWords(e.target.value)} /></label>
        <label>Show<select value={show} onChange={(e) => setShow(e.target.value as Show)}>{SHOW.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
      </div>
      <div className="legend"><span><i className="full" />Solved</span><span><i className="unsure" />Not sure</span><span><i className="missing" />Mistake</span><span><i className="extra" />Not done</span></div>
      {!found && <div className="row"><FoldAll ids={[...subjects, APTITUDE]} folds={folds} what="subjects" /></div>}
      {found && !lines.length && <p>{show === 'all' ? 'No topic has these words. Try a shorter word.' : 'Nothing fits. Choose "All questions" to see everything again.'}</p>}
      {subjects.map((name) => {
        const mine = lines.filter((l) => l.subject === name), n = score(all.filter((l) => l.subject === name), shared);
        const body = <div className="fold-body">{mine.map((l) => <Line key={`${l.line} ${found}`} line={l} shared={shared} found={found} />)}</div>;
        if (found) return <section key={name}><h2>{name}</h2>{body}</section>;
        return (
          <Fold key={name} id={name} folds={folds} title={<h2>{name}</h2>}
            side={<span className="chips"><span className="chip done">{total(name).toFixed(1)} marks</span>{n.gap > 0 && <span className="chip missed">{n.gap} {n.gap === 1 ? 'mistake' : 'mistakes'}</span>}{n.again > 0 && <span className="chip unsure">{n.again} not sure</span>}<span className="chip done">{n.ok} of {n.all} solved</span></span>}>
            {body}
          </Fold>
        );
      })}
      {!found && <Fold id={APTITUDE} folds={folds} title={<h2>{APTITUDE}</h2>}>
        <div className="fold-body"><Aptitude lines={coverage.aptitude} wanted={wanted} /></div>
      </Fold>}
    </main>
  );
}
