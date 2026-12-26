// Proof that nothing is missed: every syllabus line and every past question, with the gaps in red.
import { useEffect, useState } from 'react';
import { loadCoverage } from '../data/topics';
import { tally, type AptitudeLine, type AptitudeQuestion, type Coverage, type CoverageLine, type CoverageQuestion } from '../domain/coverage';
import { questionNumber } from '../domain/topic';
import { useStudy } from '../useStudy';

const STATUS = { full: 'Solved in full', short: 'Short answer', missing: 'Missing', extra: 'Older or another paper, not in a topic yet', dropped: 'Not in the 2027 syllabus' };

// Opening a question from this page counts as having seen it.
function useOpened() {
  const { record } = useStudy();
  return (url: string) => void record({ kind: 'opened', topic: 'coverage', step: '', attempt: crypto.randomUUID(), question: questionNumber(url) });
}

function Question({ q }: { q: CoverageQuestion }) {
  const opened = useOpened();
  return (
    <li className={q.status}>
      {q.locked ? <span>{q.ref}</span> : <a href={q.url} target="_blank" rel="noopener" onClick={() => opened(q.url)}>{q.ref}</a>}
      <span>{STATUS[q.status]}{q.note && (q.status === 'dropped' ? `: ${q.note}` : `. Partly outside the 2027 syllabus: ${q.note}`)}{q.locked && '. Kept unseen for a mock'}</span>
    </li>
  );
}

function Line({ line }: { line: CoverageLine }) {
  const [open, setOpen] = useState(false);
  const t = tally(line.questions), done = t.full + t.short;
  return (
    <details className="coverage-line" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <strong>{line.line}</strong>
        <span className="meter" aria-hidden="true">
          <i className="full" style={{ flexGrow: t.full }} /><i className="short" style={{ flexGrow: t.short }} /><i className="missing" style={{ flexGrow: t.missing }} /><i className="extra" style={{ flexGrow: t.all - done - t.missing }} />
        </span>
        <span className={t.missing || !t.all ? 'red' : ''}>{!t.all ? 'No past question' : t.missing ? `${t.missing} missing` : 'Nothing missing since 2016'}</span>
        <span className="soft">{done} of {t.all} done</span>
      </summary>
      {open && <ul>{line.questions.map((q) => <Question key={q.id} q={q} />)}</ul>}
    </details>
  );
}

const KIND = { paper: 'GATE CSE', locked: 'Kept unseen for a mock', extra: 'Another paper, extra practice' };

function Aptitude({ lines, wanted }: { lines: AptitudeLine[]; wanted?: string }) {
  const opened = useOpened();
  const count = (qs: AptitudeQuestion[], kind: AptitudeQuestion['kind']) => qs.filter((q) => q.kind === kind).length;
  const all = lines.flatMap((l) => l.questions);
  return (
    <section>
      <h2>Aptitude</h2>
      <p>The last 12 years, 2015 to 2026: {count(all, 'paper')} questions from GATE CSE papers and {count(all, 'extra')} from other papers. {count(all, 'locked')} more stay closed until their mock. Aptitude is not counted in the numbers above.</p>
      <p className="soft">Short answers are not written yet. Until then, each question opens on GATE Overflow.</p>
      {lines.map((l) => (
        <details key={l.line} id={l.line} className="coverage-line" open={l.line === wanted}>
          <summary><strong>{l.line}</strong><span className="soft">{l.questions.length} questions</span></summary>
          <ul>{l.questions.map((q) => (
            <li key={q.id}>{q.kind === 'locked' ? <span>{q.ref}</span> : <a href={q.url} target="_blank" rel="noopener" onClick={() => opened(q.url)}>{q.ref}</a>}<span>{KIND[q.kind]}</span></li>
          ))}</ul>
        </details>
      ))}
    </section>
  );
}

function Papers({ papers }: { papers: Coverage['papers'] }) {
  return (
    <section>
      <h2>Is every past question on the list?</h2>
      <p>Each GATE CSE paper has 55 technical questions. They were looked up one by one. The 10 aptitude questions are in their own section above.</p>
      <div className="wide"><table className="papers">
        <thead><tr><th>Paper</th><th>Technical questions</th><th>Not in the PDFs</th></tr></thead>
        <tbody>{Object.entries(papers).map(([name, p]) => {
          const lost = p.notFound.map(String);
          return <tr key={name}><td>{name}</td><td>{p.found} of 55</td><td className={lost.length ? 'red' : ''}>{[...lost, ...p.outOfSyllabus.map((x) => `${x} (not in the 2027 syllabus)`)].join(', ') || 'None'}</td></tr>;
        })}</tbody>
      </table></div>
    </section>
  );
}

export function CoverageView({ wanted }: { wanted?: string }) {
  const [c, setC] = useState<Coverage | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadCoverage().then(setC).catch(() => setFailed(true)); }, []);
  // The first screen links to one aptitude list, for example #/coverage/Verbal aptitude
  useEffect(() => { if (c && wanted) document.getElementById(wanted)?.scrollIntoView(); }, [c, wanted]);
  if (!c) return <main className="page"><p>{failed ? 'The coverage list did not load. Reload the page to try again.' : 'Loading…'}</p></main>;
  const all = tally(c.lines.flatMap((l) => l.questions));
  const subjects = [...new Set(c.lines.map((l) => l.subject))];
  return (
    <main className="page">
      <h1>Coverage</h1>
      <p className="big">{all.missing} of {all.recent} GATE CSE questions since 2016 still need a solution. From all years, {all.full} are solved in full and {all.short} have a short answer.</p>
      <div className="legend"><span><i className="full" />Solved in full</span><span><i className="short" />Short answer</span><span><i className="missing" />Missing, since 2016</span><span><i className="extra" />Older, another paper, or not in the 2027 syllabus</span></div>
      {subjects.map((s) => (
        <section key={s}><h2>{s}</h2>{c.lines.filter((l) => l.subject === s).map((l) => <Line key={l.line} line={l} />)}</section>
      ))}
      <Aptitude lines={c.aptitude} wanted={wanted} />
      <Papers papers={c.papers} />
      <p className="soft">Counted by a script from the GATE Overflow PDFs and the topic files on {c.made}. Which label belongs to which syllabus line is Claude's reading.</p>
    </main>
  );
}
