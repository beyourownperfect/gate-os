// The whole 2027 syllabus: every line with its past questions, and how you did on them.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { shortName } from '../domain/roadmap';
import { fromQuestion } from '../cameFrom';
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
  leave: (line: string, question: string) => void;
  results: Map<string, Result>; pages: Map<string, string>; shorts: Map<string, string>; questions: Record<string, OfficialQuestion>;
  solved: Set<string>; // paper questions with a full solution of their own
  marks: Map<string, number>; most: number; // what each line brings in one paper on average
  sessions: Session[]; show: Show;
  back?: string; // the line you left for a question
  wanted?: string; // the line that a link on the first screen asks for
}

type Show = 'all' | 'open' | 'gap' | 'again';
const SHOW: Array<[Show, string]> = [['all', 'All questions'], ['open', 'Not solved yet'], ['gap', 'My mistakes'], ['again', 'Not sure']];
const fits = (show: Show, r: Result | undefined) => show === 'all' || (show === 'open' ? r !== 'ok' : r === show);

// Where you were, so that coming back from a question shows the same place. Kept for this tab only, also after a reload.
interface Place { show: Show; words: string; line: string; question: string }
const PLACE = 'gateos-syllabus-place';
const readPlace = (): Place | null => { try { return JSON.parse(sessionStorage.getItem(PLACE) ?? 'null') as Place | null; } catch { return null; } };
const keepPlace = (place: Place) => { try { sessionStorage.setItem(PLACE, JSON.stringify(place)); } catch { /* then you come back to the top */ } };

// A question on GATE Overflow. Opening it counts as having seen it.
function Outside({ q }: { q: { ref: string; url: string } }) {
  const { record } = useStudy();
  const opened = () => void record({ kind: 'opened', topic: 'coverage', step: '', attempt: crypto.randomUUID(), question: questionNumber(q.url) });
  return <a href={q.url} target="_blank" rel="noopener" onClick={opened}>{q.ref}</a>;
}

// One question of a list, with its status.
function Row({ q, link, side, shared }: { q: { ref: string; url: string }; link: ReactNode; side?: string; shared: Shared }) {
  const number = questionNumber(q.url);
  return (
    <li data-number={number}>
      {link}
      <span className="line-side">{side && <span className="soft">{side}</span>}<StatusMenu number={number} name={q.ref} page={shared.pages.get(number) ?? ''} result={shared.results.get(number)} /></span>
    </li>
  );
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
  const [open, setOpen] = useState(shared.back === name || shared.wanted === name), [start] = useState(open);
  const status = (q: { url: string }) => results.get(questionNumber(q.url));
  const here = line.questions.filter((q) => isHere(q, shared)), short = line.questions.filter((q) => !isHere(q, shared) && shorts.has(questionNumber(q.url)));
  const outside = line.questions.filter((q) => !isHere(q, shared) && !short.includes(q) && !q.locked && q.status !== 'dropped');
  // Extra practice is a choice, so it is not part of "Not solved yet".
  const extra = show === 'open' ? [] : outside.filter((q) => fits(show, status(q))), tried = outside.filter((q) => status(q) === 'ok').length;
  const locked = line.questions.filter((q) => q.locked).length;
  const { ok, again, gap } = score([line], shared);
  return (
    <details id={name} className="coverage-line" open={found || start || undefined} onToggle={(e) => { if (e.target === e.currentTarget) setOpen(e.currentTarget.open); }}>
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
              {next && <a className="btn small go" href={pageOf(next, pages)} onClick={() => shared.leave(name, questionNumber(next.url))}>Solve the next one</a>}
              {notes.map((s) => <a key={s.entry.id} href={`#/topic/${s.entry.id}`}>Concept notes: {s.entry.name}</a>)}
            </div>
          )}
          <ul>
            {here.filter((q) => fits(show, status(q))).map((q) => (
              <Row key={q.id} q={q} shared={shared} side={pages.has(questionNumber(q.url)) || shared.solved.has(questionNumber(q.url)) ? 'Full solution' : undefined}
                link={<a href={pageOf(q, pages)} onClick={() => shared.leave(name, questionNumber(q.url))}>{q.ref}</a>} />
            ))}
            {short.filter((q) => fits(show, status(q))).map((q) => (
              <Row key={q.id} q={q} shared={shared} side="Short answer" link={<a href={shorts.get(questionNumber(q.url))} onClick={() => shared.leave(name, questionNumber(q.url))}>{q.ref}</a>} />
            ))}
          </ul>
          {show === 'all' && locked > 0 && <p className="soft">{locked} more {locked === 1 ? 'is' : 'are'} in the papers kept for your mocks.</p>}
          {extra.length > 0 && (
            <details className="fold" open={show !== 'all' || undefined}>
              <summary>Extra practice: {extra.length} older or from other papers{tried > 0 && `, ${tried} solved`}</summary>
              <div><p className="soft">These open on GATE Overflow. Mark them here when you have solved them.</p><ul>{extra.map((q) => <Row key={q.id} q={q} shared={shared} link={<Outside q={q} />} />)}</ul></div>
            </details>
          )}
        </>
      )}
    </details>
  );
}

const KIND = { paper: 'GATE CSE', locked: 'Kept for a mock', extra: 'Another paper, extra practice' };

function Aptitude({ lines, wanted, shared }: { lines: AptitudeLine[]; wanted?: string; shared: Shared }) {
  const count = (kind: AptitudeQuestion['kind']) => lines.flatMap((l) => l.questions).filter((q) => q.kind === kind).length;
  return (
    <>
      <p>2015 to 2026: {count('paper')} questions from GATE CSE papers and {count('extra')} from other papers. They open on GATE Overflow. {count('locked')} more wait for your mocks.</p>
      {lines.map((l) => (
        <details key={l.line} id={l.line} className="coverage-line" open={l.line === wanted}>
          <summary><strong>{l.line}</strong><span className="soft">{l.questions.filter((q) => shared.results.get(questionNumber(q.url)) === 'ok').length} of {l.questions.length} solved</span></summary>
          <ul>{l.questions.map((q) => (q.kind === 'locked' ? <li key={q.id}><span>{q.ref}</span><span className="soft">{KIND.locked}</span></li>
            : <Row key={q.id} q={q} shared={shared} side={KIND[q.kind]} link={<Outside q={q} />} />))}</ul>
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
  // The first screen links to one topic or aptitude list, for example #/syllabus/Verbal aptitude
  useEffect(() => { if (data && wanted) requestAnimationFrame(() => document.getElementById(wanted)?.scrollIntoView()); }, [data, wanted]);
  const pages = useMemo(() => questionPages(Object.fromEntries(Object.entries(files).map(([id, f]) => [id, f.steps]))), [files]), shorts = useMemo(() => shortAnswerPages(files), [files]);
  const results = useMemo(() => resultsByQuestion(log), [log]);
  const { sessions } = useSessions();
  const topics = useMemo(() => (data ? topicsOf(data[0], papersOf(data[0])) : []), [data]);
  const [place] = useState(() => (!wanted && fromQuestion() ? readPlace() : null));
  const [show, setShow] = useState<Show>(place?.show ?? 'all'), [words, setWords] = useState(place?.words ?? '');
  // Back from a question: show it again.
  useEffect(() => {
    if (data && place) requestAnimationFrame(() => document.querySelector(`[data-number="${place.question}"]`)?.scrollIntoView({ block: 'center' }));
  }, [data, place]);
  const folds = useFolds('syllabus', () => false);
  // Such a link opens the header around it too. A topic is written as "subject: topic".
  useEffect(() => { if (wanted) folds.set([wanted.includes(': ') ? wanted.split(': ')[0] : APTITUDE], true); }, [wanted]);
  if (!data) return <main className="page"><p>{failed ? 'The syllabus did not load. Reload the page to try again.' : 'Loading…'}</p></main>;
  const [coverage, questions, solved] = data;
  const marks = new Map(topics.map((t) => [t.line, t.marks])), weight = (l: CoverageLine) => marks.get(`${l.subject}: ${l.line}`) ?? 0;
  const shared: Shared = { results, pages, shorts, questions, solved: new Set(solved), marks, most: topics[0].marks, sessions, show, back: place?.line, wanted, leave: (line, question) => keepPlace({ show, words, line, question }) };
  // Searching or filtering shows only what fits, already open.
  const looking = words.trim().toLowerCase(), found = Boolean(looking) || show !== 'all';
  const all = coverage.lines.filter((l) => l.line !== LINE_NOT_NAMED).sort((a, b) => weight(b) - weight(a));
  const lines = all.filter((l) => `${l.subject} ${l.line} ${shortName(`${l.subject}: ${l.line}`)}`.toLowerCase().includes(looking)
    && (show === 'all' || l.questions.some((q) => !q.locked && (show !== 'open' || isHere(q, shared)) && fits(show, results.get(questionNumber(q.url))))));
  const total = (name: string) => all.filter((l) => l.subject === name).reduce((sum, l) => sum + weight(l), 0);
  const aptitude = coverage.aptitude.map((l) => ({ ...l, questions: l.questions.filter((q) => q.kind !== 'locked' && fits(show, results.get(questionNumber(q.url)))) })).filter((l) => l.questions.length);
  const aptitudeFound = (show === 'gap' || show === 'again') && !looking && aptitude.length > 0;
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
      {found && !lines.length && !aptitudeFound && <p>{show === 'all' ? 'No topic has these words. Try a shorter word.' : 'Nothing fits. Choose "All questions" to see everything again.'}</p>}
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
        <div className="fold-body"><Aptitude lines={coverage.aptitude} wanted={wanted} shared={shared} /></div>
      </Fold>}
      {aptitudeFound && (
        <section><h2>{APTITUDE}</h2><div className="fold-body">{aptitude.map((l) => (
          <div key={l.line} className="coverage-line"><strong>{l.line}</strong><ul>{l.questions.map((q) => <Row key={q.id} q={q} shared={shared} link={<Outside q={q} />} />)}</ul></div>
        ))}</div></section>
      )}
    </main>
  );
}
