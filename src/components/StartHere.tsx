// The five topics that bring the most marks and are not finished yet. All the others are on the Syllabus page.
import { shortName } from '../domain/roadmap';
import type { PaperTopic } from '../domain/paper';

export interface Opening { href: string; word: 'Start' | 'Continue' | 'Solve' }
interface Props { topics: PaperTopic[]; papers: number; opening: (line: string) => Opening }

const SHOWN = 5;

export function StartHere({ topics, papers, opening }: Props) {
  const rows = topics.slice(0, SHOWN);
  if (!rows.length) return null;
  return (
    <section className="start">
      <h2>Start here</h2>
      <p>These topics bring the most marks in a paper. Take them in this order.</p>
      <ol>
        {rows.map((t, i) => {
          const asked = t.perPaper.filter(Boolean).length, { href, word } = opening(t.line);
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
            </li>
          );
        })}
      </ol>
      <a className="start-all" href="#/syllabus">See every topic in the syllabus</a>
    </section>
  );
}
