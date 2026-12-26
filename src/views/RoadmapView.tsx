// The first screen: one next step on top, then everything that is left.
import { useEffect, useState } from 'react';
import { loadCoverage, loadTopic } from '../data/topics';
import { countSteps, topicState, type Counts } from '../domain/log';
import type { Coverage, CoverageLine } from '../domain/coverage';
import { daysUntil, EXAM_DAY, ROADMAP, studiedOnce, type RoadmapSubject } from '../domain/roadmap';
import type { Step, TopicEntry } from '../domain/topic';
import { useStudy } from '../useStudy';

interface Progress { entry: TopicEntry; counts: Counts; steps: Step[]; started: boolean; finished: boolean; lastAt: string }

// How far each topic is, read from the log.
function useProgress(): Progress[] {
  const { topics, log } = useStudy();
  const [steps, setSteps] = useState<Record<string, Step[]>>({});
  useEffect(() => {
    for (const t of topics) loadTopic(t.id).then((file) => setSteps((s) => ({ ...s, [t.id]: file.steps }))).catch(() => undefined);
  }, [topics]);
  return topics.map((entry) => {
    const mine = log.filter((e) => e.topic === entry.id && e.kind === 'answer');
    const list = steps[entry.id] ?? [], results = topicState(log, entry.id).results;
    return {
      entry, steps: list, started: mine.length > 0, lastAt: mine.at(-1)?.at ?? '',
      counts: list.length ? countSteps(list, results) : { explained: 0, toExplain: entry.explain, solved: 0, toSolve: entry.solve },
      finished: list.length > 0 && list.every((s) => results[s.id] === 'ok'),
    };
  });
}

const progressText = (c: Counts) => `Explained ${c.explained} of ${c.toExplain}, solved ${c.solved} of ${c.toSolve}`;

// Finish what is open, the latest first. Otherwise take the next topic in roadmap order.
function chooseNext(all: Progress[]): Progress | undefined {
  const order = (p: Progress) => ROADMAP.findIndex((s) => s.parts.includes(p.entry.subject));
  const open = all.filter((p) => !p.finished);
  return open.filter((p) => p.started).sort((a, b) => b.lastAt.localeCompare(a.lastAt))[0] ?? [...open].sort((a, b) => order(a) - order(b))[0];
}

function LineRow({ line, topics }: { line: CoverageLine; topics: Progress[] }) {
  const recent = line.questions.filter((q) => q.recent).length;
  const asked = line.questions.length ? `${recent} past questions since 2016` : 'No past question yet';
  return (
    <li>
      <div><strong>{line.line}</strong><span className="soft">{asked}</span></div>
      {topics.length ? topics.map((p) => (
        <a key={p.entry.id} className={`btn small ${p.finished ? '' : 'go'}`} href={`#/topic/${p.entry.id}`}>
          {p.started ? (p.finished ? 'Open' : 'Continue') : 'Start'} {p.entry.name.toLowerCase()}
        </a>
      )) : <span className={studiedOnce(line.subject, line.line) ? 'state once' : 'state'}>{studiedOnce(line.subject, line.line) ? 'Studied once, needs recovery' : 'Not started'}</span>}
      {topics.map((p) => <span key={p.entry.id} className="soft wide-line">{progressText(p.counts)}</span>)}
    </li>
  );
}

function SubjectRow({ subject: s, coverage, progress, open }: { subject: RoadmapSubject; coverage: Coverage; progress: Progress[]; open: boolean }) {
  const lines = coverage.lines.filter((l) => s.parts.includes(l.subject) && !l.line.startsWith('Not named'));
  const ready = progress.filter((p) => s.parts.includes(p.entry.subject)).length;
  return (
    <details className="subject" open={open}>
      <summary>
        <strong>{s.name}</strong><span>{s.when}</span><span>{s.marks} marks</span><span>{s.hours} h</span>
        <span className="soft">{ready ? `${ready} ${ready === 1 ? 'session' : 'sessions'} ready` : s.note}</span>
      </summary>
      <ul>{lines.map((l) => (
        <LineRow key={l.subject + l.line} line={l} topics={progress.filter((p) => p.entry.subject === l.subject && p.entry.lines.includes(l.line))} />
      ))}</ul>
    </details>
  );
}

export function RoadmapView() {
  const progress = useProgress();
  const [coverage, setCoverage] = useState<Coverage | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadCoverage().then(setCoverage).catch(() => setFailed(true)); }, []);
  const next = chooseNext(progress), days = daysUntil(EXAM_DAY, new Date());
  const firstOpen = next && ROADMAP.find((s) => s.parts.includes(next.entry.subject));
  return (
    <main>
      <section className="hero">
        <div>
          {next ? (
            <>
              <span className="kind">{next.started ? 'Continue where you stopped' : 'Next step'}</span>
              <h1>{next.entry.name}</h1>
              <p>{next.started ? `${progressText(next.counts)}.` : `${next.entry.subject}. ${next.entry.explain} ideas to explain and ${next.entry.solve} questions to solve.`}</p>
              <a className="btn go" href={`#/topic/${next.entry.id}`}>{next.started ? 'Continue the session' : 'Start the session'}</a>
            </>
          ) : (
            <>
              <h1>Every session here is done for today</h1>
              <p>New topics appear on the roadmap as soon as they are made.</p>
              <a className="btn go" href="#/gaps">Look at my gaps</a>
            </>
          )}
        </div>
        {days > 0 && <p className="days"><strong>{days}</strong> {days === 1 ? 'day' : 'days'} to 6 February</p>}
      </section>
      <section className="page">
        <h2>Roadmap to 23 January</h2>
        <p className="soft">Marks are averages for 2024 to 2026. Hours are estimates for the core of each subject.</p>
        {coverage ? ROADMAP.map((s) => <SubjectRow key={s.name} subject={s} coverage={coverage} progress={progress} open={s === firstOpen} />)
          : <p>{failed ? 'The roadmap did not load. Reload the page to try again.' : 'Loading the roadmap…'}</p>}
      </section>
    </main>
  );
}
