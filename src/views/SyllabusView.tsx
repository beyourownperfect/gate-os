// The whole 2027 syllabus: every line with its past questions, and how you did on them.
import { useEffect, useMemo, useState } from 'react';
import { AnswerMark } from '../components/AnswerMark';
import { loadCoverage, loadQuestions } from '../data/topics';
import type { AptitudeLine, AptitudeQuestion, Coverage, CoverageLine, CoverageQuestion } from '../domain/coverage';
import { answersByQuestion, grade, type Answered } from '../domain/log';
import type { OfficialQuestion } from '../domain/officialAnswer';
import { LINE_NOT_NAMED, pageOf, questionPages } from '../domain/paper';
import { questionNumber } from '../domain/topic';
import { useStudy } from '../useStudy';
import { useTopicSteps } from '../useTopicSteps';

interface Shared { answers: Map<string, Answered>; pages: Map<string, string>; questions: Record<string, OfficialQuestion> }

// A question on GATE Overflow. Opening it counts as having seen it.
function Outside({ q }: { q: { ref: string; url: string } }) {
  const { record } = useStudy();
  const opened = () => void record({ kind: 'opened', topic: 'coverage', step: '', attempt: crypto.randomUUID(), question: questionNumber(q.url) });
  return <a href={q.url} target="_blank" rel="noopener" onClick={opened}>{q.ref}</a>;
}

function Line({ line, answers, pages, questions }: { line: CoverageLine } & Shared) {
  const [open, setOpen] = useState(false);
  const isHere = (q: CoverageQuestion) => !q.locked && (pages.has(questionNumber(q.url)) || questionNumber(q.url) in questions);
  const here = line.questions.filter(isHere), outside = line.questions.filter((q) => !isHere(q) && !q.locked && q.status !== 'dropped');
  const locked = line.questions.filter((q) => q.locked).length;
  const answerTo = (q: CoverageQuestion) => answers.get(questionNumber(q.url));
  const n = (result: string) => here.filter((q) => { const a = answerTo(q); return a && grade(a) === result; }).length;
  const ok = n('ok'), again = n('again'), gap = n('gap');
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
            const answer = answerTo(q);
            return <li key={q.id}><a href={pageOf(q, pages)}>{q.ref}</a>{answer && <AnswerMark answer={answer} />}</li>;
          })}</ul>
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
    <section>
      <h2>Aptitude</h2>
      <p>2015 to 2026: {count('paper')} questions from GATE CSE papers and {count('extra')} from other papers. They open on GATE Overflow. {count('locked')} more wait for your mocks.</p>
      {lines.map((l) => (
        <details key={l.line} id={l.line} className="coverage-line" open={l.line === wanted}>
          <summary><strong>{l.line}</strong><span className="soft">{l.questions.length} questions</span></summary>
          <ul>{l.questions.map((q) => <li key={q.id}>{q.kind === 'locked' ? <span>{q.ref}</span> : <Outside q={q} />}<span className="soft">{KIND[q.kind]}</span></li>)}</ul>
        </details>
      ))}
    </section>
  );
}

export function SyllabusView({ wanted }: { wanted?: string }) {
  const { log } = useStudy(), steps = useTopicSteps();
  const [data, setData] = useState<[Coverage, Record<string, OfficialQuestion>] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { Promise.all([loadCoverage(), loadQuestions()]).then(setData).catch(() => setFailed(true)); }, []);
  // The first screen links to one aptitude list, for example #/syllabus/Verbal aptitude
  useEffect(() => { if (data && wanted) document.getElementById(wanted)?.scrollIntoView(); }, [data, wanted]);
  const pages = useMemo(() => questionPages(steps), [steps]), answers = useMemo(() => answersByQuestion(log), [log]);
  if (!data) return <main className="page"><p>{failed ? 'The syllabus did not load. Reload the page to try again.' : 'Loading…'}</p></main>;
  const [coverage, questions] = data, lines = coverage.lines.filter((l) => l.line !== LINE_NOT_NAMED);
  return (
    <main className="page">
      <h1>Syllabus</h1>
      <p className="big">Every topic of GATE 2027 CS with its past questions. Open a topic and solve them one by one.</p>
      <div className="legend"><span><i className="full" />Right and sure</span><span><i className="unsure" />Right, not sure</span><span><i className="missing" />Missed</span><span><i className="extra" />Not answered</span></div>
      {[...new Set(lines.map((l) => l.subject))].map((s) => (
        <section key={s}><h2>{s}</h2>{lines.filter((l) => l.subject === s).map((l) => <Line key={l.line} line={l} {...{ answers, pages, questions }} />)}</section>
      ))}
      <Aptitude lines={coverage.aptitude} wanted={wanted} />
    </main>
  );
}
