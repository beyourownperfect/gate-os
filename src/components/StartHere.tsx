// The five topics that bring the most marks and are not finished yet, then every topic that has a full note.
// All the others are on the Syllabus page.
import { shortName } from '../domain/roadmap';
import type { PaperTopic } from '../domain/paper';

export interface Opening { href: string; word: 'Start' | 'Continue' | 'Solve' }
interface Note { id: string; name: string; line: string }
interface Props { topics: PaperTopic[]; papers: number; opening: (line: string) => Opening; notes: Note[] }

const SHOWN = 5;
const questionsOf = (line: string) => `#/syllabus/${encodeURIComponent(line)}`;

export function StartHere({ topics, papers, opening, notes }: Props) {
  const rows = topics.slice(0, SHOWN);
  if (!rows.length) return null;
  return (
    <section className="start">
      <h2>Start here</h2>
      <p>These topics bring the most marks in a paper. Take them in this order.</p>
      <ol>
        {rows.map((t, i) => {
          const asked = t.perPaper.filter(Boolean).length, { href, word } = opening(t.line), full = notes.filter((n) => n.line === t.line);
          return (
            <li key={t.line}>
              <a href={href}>
                <b>{i + 1}</b>
                <span>
                  <strong>{shortName(t.line)}</strong>
                  <span className="weight"><i style={{ width: `${(t.marks / rows[0].marks) * 45}%` }} /><b>{t.marks.toFixed(1)} marks</b></span>
                  <small>{asked === papers ? 'Asked in every paper' : `Asked in ${asked} of ${papers} papers`}</small>
                </span>
                <em>{word}</em>
              </a>
              <p className="start-jumps">
                {full.map((n) => <a key={n.id} href={`#/topic/${n.id}/note`}>{full.length > 1 ? `Full note: ${n.name}` : 'Full note'}</a>)}
                <a href={questionsOf(t.line)} aria-label={`Past questions on ${shortName(t.line)}`}>Past questions</a>
              </p>
            </li>
          );
        })}
      </ol>
      {notes.length > 0 && (
        <div className="start-notes">
          <h3>Topics with a full note</h3>
          <ul>
            {notes.map((n) => (
              <li key={n.id}><strong>{n.name}</strong><span><a href={`#/topic/${n.id}/note`} aria-label={`Full note on ${n.name}`}>Full note</a><a href={questionsOf(n.line)} aria-label={`Past questions on ${n.name}`}>Past questions</a></span></li>
            ))}
          </ul>
        </div>
      )}
      <a className="start-all" href="#/syllabus">See every topic in the syllabus</a>
    </section>
  );
}
