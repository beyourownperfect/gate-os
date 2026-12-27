// Beside the paper: the five topics that bring the most marks and are not finished yet. Below it: every topic with a full note.
// All the others are on the Syllabus page.
import { shortName } from '../domain/roadmap';
import type { PaperTopic } from '../domain/paper';
import { Fold, useFolds } from './Folds';

interface Note { id: string; name: string; subject: string; line: string }
interface Props { topics: PaperTopic[]; papers: number; notes: Note[] }

const SHOWN = 5;

const FullNote = ({ note, label = 'Full note' }: { note: Note; label?: string }) => <a className="pick note-pick" href={`#/topic/${note.id}/note`} aria-label={`Full note on ${note.name}`}>{label}</a>;
const PastQuestions = ({ line, name }: { line: string; name: string }) => <a className="pick" href={`#/syllabus/${encodeURIComponent(line)}`} aria-label={`Past questions on ${name}`}>Past questions</a>;

export function StartHere({ topics, papers, notes }: Props) {
  const rows = topics.slice(0, SHOWN);
  if (!rows.length) return null;
  return (
    <section className="start">
      <h2>Start here</h2>
      <p>The topics that bring the most marks.</p>
      <ol>
        {rows.map((t, i) => {
          const asked = t.perPaper.filter(Boolean).length, full = notes.filter((n) => n.line === t.line);
          return (
            <li key={t.line}>
              <b>{i + 1}</b>
              <div>
                <strong>{shortName(t.line)}</strong>
                <span className="weight"><i style={{ width: `${(t.marks / rows[0].marks) * 45}%` }} /><b>{t.marks.toFixed(1)} marks</b></span>
                <small>{asked === papers ? 'Asked in every paper' : `Asked in ${asked} of ${papers} papers`}</small>
              </div>
              <div className="picks">
                {full.map((n) => <FullNote key={n.id} note={n} label={full.length > 1 ? n.name : undefined} />)}
                <PastQuestions line={t.line} name={shortName(t.line)} />
              </div>
            </li>
          );
        })}
      </ol>
      <a className="start-all" href="#/syllabus">See every topic in the syllabus</a>
    </section>
  );
}

// Every topic with a full note, under its subject. A long list scrolls inside the box.
export function FullNotes({ notes }: { notes: Note[] }) {
  const folds = useFolds('roadmap', () => true);
  if (!notes.length) return null;
  const topics = (n: number) => `${n} ${n === 1 ? 'topic' : 'topics'}`;
  const subjects = [...new Set(notes.map((n) => n.subject))].sort();
  return (
    <section className="full-notes">
      <Fold id="full-notes" folds={folds} title={<h2>Full notes</h2>} side={<span className="chip">{topics(notes.length)}</span>}>
        <div className="full-notes-list" role="region" aria-label="Full notes by subject" tabIndex={0}>
          {subjects.map((subject) => {
            const mine = notes.filter((n) => n.subject === subject);
            return (
              <Fold key={subject} id={`full-notes/${subject}`} folds={folds} look="strip" title={<h3>{subject}</h3>} side={<span>{topics(mine.length)}</span>}>
                <ul>
                  {mine.map((n) => <li key={n.id}><strong>{n.name}</strong><div className="picks"><FullNote note={n} /><PastQuestions line={n.line} name={n.name} /></div></li>)}
                </ul>
              </Fold>
            );
          })}
        </div>
      </Fold>
    </section>
  );
}
