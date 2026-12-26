// The whole 2027 syllabus: every line with its past questions, and how you did on them.
import { useEffect, useMemo, useState } from 'react';
import { AnswerMark } from '../components/AnswerMark';
import { Fold, FoldAll, useFolds } from '../components/Folds';
import { loadCoverage, loadQuestions } from '../data/topics';
import type { AptitudeLine, AptitudeQuestion, Coverage, CoverageLine, CoverageQuestion } from '../domain/coverage';
import { answersByQuestion, grade, type Answered } from '../domain/log';
import type { OfficialQuestion } from '../domain/officialAnswer';
import { LINE_NOT_NAMED, pageOf, questionPages, shortAnswerPages } from '../domain/paper';
import { questionNumber } from '../domain/topic';
import { useStudy } from '../useStudy';
import { useTopicFiles } from '../useTopicSteps';

interface Shared { answers: Map<string, Answered>; pages: Map<string, string>; shorts: Map<string, string>; questions: Record<string, OfficialQuestion> }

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
    const a = shared.answers.get(questionNumber(q.url));
    if (a) n[grade(a)]++;
  }
  return { ...n, all: here.length };
}

function Line({ line, shared }: { line: CoverageLine; shared: Shared }) {
  const { answers, pages, shorts } = shared;
  const [open, setOpen] = useState(false);
  const here = line.questions.filter((q) => isHere(q, shared)), short = line.questions.filter((q) => !isHere(q, shared) && shorts.has(questionNumber(q.url)));
  const outside = line.questions.filter((q) => !isHere(q, shared) && !short.includes(q) && !q.locked && q.status !== 'dropped');
  const locked = line.questions.filter((q) => q.locked).length;
  const { ok, again, gap } = score([line], shared);
  return (
    <details className="coverage-line" onToggle={(e) => { if (e.target === e.currentTarget) setOpen(e.currentTarget.open); }}>
      <summary>
        <strong>{line.line}</strong>
        <span className="meter" aria-hidden="true">
          <i className="full" style={{ flexGrow: ok }} /><i className="unsure" style={{ flexGrow: again }} /><i className="missing" style={{ flexGrow: gap }} /><i className="extra" style={{ flexGrow: here.length - ok - again - gap || (here.length ? 0 : 1) }} />
        </span>
        <span>{here.length ? `${ok} of ${here.length} right and sure` : 'No question to solve here'}</span>
      </summary>
      {open && (
        <>
          <ul>{here.map((q) => {
            const answer = answers.get(questionNumber(q.url));
            return <li key={q.id}><a href={pageOf(q, pages)}>{q.ref}</a>
              <span className="line-side">{pages.has(questionNumber(q.url)) && <span className="soft">Full solution</span>}{answer && <AnswerMark answer={answer} />}</span></li>;
          })}{short.map((q) => <li key={q.id}><a href={shorts.get(questionNumber(q.url))}>{q.ref}</a><span className="soft">Short answer</span></li>)}</ul>
          {locked > 0 && <p className="soft">{locked} more {locked === 1 ? 'is' : 'are'} in the papers kept for your mocks.</p>}
          {outside.length > 0 && (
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
  const [data, setData] = useState<[Coverage, Record<string, OfficialQuestion>] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { Promise.all([loadCoverage(), loadQuestions()]).then(setData).catch(() => setFailed(true)); }, []);
  // The first screen links to one aptitude list, for example #/syllabus/Verbal aptitude
  useEffect(() => { if (data && wanted) document.getElementById(wanted)?.scrollIntoView(); }, [data, wanted]);
  const pages = useMemo(() => questionPages(Object.fromEntries(Object.entries(files).map(([id, f]) => [id, f.steps]))), [files]), shorts = useMemo(() => shortAnswerPages(files), [files]);
  const answers = useMemo(() => answersByQuestion(log), [log]);
  const folds = useFolds('syllabus', (id) => id === APTITUDE && Boolean(wanted));
  // The link to one aptitude list opens its header too.
  useEffect(() => { if (wanted) folds.set([APTITUDE], true); }, [wanted]);
  if (!data) return <main className="page"><p>{failed ? 'The syllabus did not load. Reload the page to try again.' : 'Loading…'}</p></main>;
  const [coverage, questions] = data, lines = coverage.lines.filter((l) => l.line !== LINE_NOT_NAMED);
  const subjects = [...new Set(lines.map((l) => l.subject))], shared = { answers, pages, shorts, questions };
  return (
    <main className="page">
      <h1>Syllabus</h1>
      <p className="big">Every topic of GATE 2027 CS with its past questions. Open a subject, then a topic, and solve them one by one.</p>
      <div className="legend"><span><i className="full" />Right and sure</span><span><i className="unsure" />Right, not sure</span><span><i className="missing" />Missed</span><span><i className="extra" />Not answered</span></div>
      <div className="row"><FoldAll ids={[...subjects, APTITUDE]} folds={folds} what="subjects" /></div>
      {subjects.map((name) => {
        const mine = lines.filter((l) => l.subject === name), { ok, again, gap, all } = score(mine, shared);
        return (
          <Fold key={name} id={name} folds={folds} title={<h2>{name}</h2>}
            side={<span className="chips">{gap > 0 && <span className="chip missed">{gap} missed</span>}{again > 0 && <span className="chip unsure">{again} not sure</span>}<span className="chip done">{ok} of {all} right</span></span>}>
            <div className="fold-body">{mine.map((l) => <Line key={l.line} line={l} shared={shared} />)}</div>
          </Fold>
        );
      })}
      <Fold id={APTITUDE} folds={folds} title={<h2>{APTITUDE}</h2>}>
        <div className="fold-body"><Aptitude lines={coverage.aptitude} wanted={wanted} /></div>
      </Fold>
    </main>
  );
}
