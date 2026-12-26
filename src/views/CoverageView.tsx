// Proof that nothing is missed: every syllabus line and every past question, with the gaps in red.
import { useEffect, useState } from 'react';
import { loadCoverage } from '../data/topics';
import { tally, type Coverage, type CoverageLine, type CoverageQuestion } from '../domain/coverage';
import { questionNumber } from '../domain/topic';
import { useStudy } from '../useStudy';

const STATUS = { full: 'Solved in full', short: 'Short answer', missing: 'Missing', extra: 'Older or another paper, not in a topic yet' };

function Question({ q }: { q: CoverageQuestion }) {
  const { record } = useStudy();
  const opened = () => void record({ kind: 'opened', topic: 'coverage', step: '', attempt: crypto.randomUUID(), question: questionNumber(q.url) });
  return (
    <li className={q.status}>
      {q.locked ? <span>{q.ref}</span> : <a href={q.url} target="_blank" rel="noopener" onClick={opened}>{q.ref}</a>}
      <span>{STATUS[q.status]}{q.locked && '. Kept unseen for a mock'}</span>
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
          <i className="full" style={{ flexGrow: t.full }} /><i className="short" style={{ flexGrow: t.short }} /><i className="missing" style={{ flexGrow: t.missing }} /><i className="extra" style={{ flexGrow: t.extra }} />
        </span>
        <span className={t.missing || !t.all ? 'red' : ''}>{!t.all ? 'No past question' : t.missing ? `${t.missing} missing` : 'Nothing missing since 2016'}</span>
        <span className="soft">{done} of {t.all} done</span>
      </summary>
      {open && <ul>{line.questions.map((q) => <Question key={q.id} q={q} />)}</ul>}
    </details>
  );
}

function Papers({ papers }: { papers: Coverage['papers'] }) {
  return (
    <section>
      <h2>Is every past question on the list?</h2>
      <p>Each GATE CSE paper has 55 technical questions. They were looked up one by one. Aptitude is left out, as you decided.</p>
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

export function CoverageView() {
  const [c, setC] = useState<Coverage | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadCoverage().then(setC).catch(() => setFailed(true)); }, []);
  if (!c) return <main className="page"><p>{failed ? 'The coverage list did not load. Reload the page to try again.' : 'Loading…'}</p></main>;
  const all = tally(c.lines.flatMap((l) => l.questions));
  const subjects = [...new Set(c.lines.map((l) => l.subject))];
  return (
    <main className="page">
      <h1>Coverage</h1>
      <p className="big">{all.missing} of {all.recent} GATE CSE questions since 2016 still need a solution. From all years, {all.full} are solved in full and {all.short} have a short answer.</p>
      <div className="legend"><span><i className="full" />Solved in full</span><span><i className="short" />Short answer</span><span><i className="missing" />Missing, since 2016</span><span><i className="extra" />Older or another paper, not in a topic yet</span></div>
      {subjects.map((s) => (
        <section key={s}><h2>{s}</h2>{c.lines.filter((l) => l.subject === s).map((l) => <Line key={l.line} line={l} />)}</section>
      ))}
      <Papers papers={c.papers} />
      <p className="soft">Counted by a script from the GATE Overflow PDFs and the topic files on {c.made}. Which label belongs to which syllabus line is Claude's reading.</p>
    </main>
  );
}
