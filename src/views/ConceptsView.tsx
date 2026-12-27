// Concept Notes: every concept from end to end, by one method: the traversal through questions.
// In the code, one traversal of a topic is called a session.
import { NotesBar } from '../components/NotesBar';
import { useSessions, type Session } from '../useSessions';
import { useTopicFiles } from '../useTopicSteps';

function Concept({ session: s, matters, latest }: { session: Session; matters: boolean; latest: boolean }) {
  const { entry, counts: c } = s, page = `#/topic/${entry.id}`;
  const done = c.explained + c.solved, all = c.toExplain + c.toSolve;
  return (
    <li className={latest ? 'concept latest' : 'concept'}>
      <h3>{entry.name}</h3>
      <span className="meter" aria-hidden="true"><i className="full" style={{ flexGrow: done }} /><i className="extra" style={{ flexGrow: all - done }} /></span>
      <p>Explained {c.explained} of {c.toExplain}, solved {c.solved} of {c.toSolve}</p>
      <div className="row">
        <a className={`btn small ${s.finished ? '' : 'go'}`} href={`${page}/session`} aria-label={`${s.started ? 'Continue' : 'Start'} ${entry.name}`}>{s.finished ? 'Go through it again' : s.started ? 'Continue' : 'Start'}</a>
        <a href={`${page}/note`} aria-label={`Full note, ${entry.name}`}>Full note</a>
        {matters && <a href={`${page}/matters`} aria-label={`What GATE asks, ${entry.name}`}>What GATE asks</a>}
      </div>
    </li>
  );
}

const METHOD: Array<[string, string]> = [
  ['Explain the idea', 'Say it out loud before you open the note.'],
  ['Answer its past questions', 'Say how sure you are, so you know which answers to trust.'],
  ['Go through the answer', 'See each step, the fast way, and why the other options are wrong.'],
  ['Change one thing', 'Solve it again with one part changed.'],
  ['Close the gaps', 'What you missed comes back until you get it right and sure.'],
];

export function ConceptsView() {
  const { sessions } = useSessions(), files = useTopicFiles();
  const subjects = [...new Set(sessions.map((s) => s.entry.subject))].sort();
  const latest = sessions.filter((s) => s.started && !s.finished).sort((a, b) => b.lastAt.localeCompare(a.lastAt))[0];
  return (
    <>
      <NotesBar here="sessions" />
      <main className="page wide">
        <h1>Traversal through questions</h1>
        <p className="big">One method for every topic. You learn it by going through its questions and their answers.</p>
        <ol className="method">{METHOD.map(([name, how]) => <li key={name}><strong>{name}</strong><span>{how}</span></li>)}</ol>
        {subjects.map((name) => (
          <section key={name}>
            <h2>{name}</h2>
            <ul className="concepts">
              {sessions.filter((s) => s.entry.subject === name).map((s) => <Concept key={s.entry.id} session={s} matters={Boolean(files[s.entry.id]?.matters)} latest={s === latest} />)}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
