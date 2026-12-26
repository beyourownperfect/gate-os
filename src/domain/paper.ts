// The first screen: how much of a real GATE paper have you covered?
// Everything here comes from the coverage list and your answers. Nothing is typed by hand.

import type { Coverage, CoverageQuestion } from './coverage';
import { questionNumber, questionOf, type Step, type Topic } from './topic';

export const LINE_NOT_NAMED = 'Not named in the 2027 syllabus';
export const QUESTIONS = 55; // technical questions in one paper. The 10 aptitude questions are kept apart.
const FIRST = 2016;
// Kept unseen for full mocks from 24 January, as in tools/coverage.py. Their questions never show here.
export const LOCKED_PAPERS = ['2025 Set 1', '2025 Set 2', '2026 Set 2'];

export interface PaperQuestion { line: string; status: CoverageQuestion['status']; url: string }
export interface Paper { name: string; year: number; questions: Array<PaperQuestion | null> } // null: not in the 2027 syllabus
export interface PaperTopic { line: string; subject: string; marks: number; perPaper: number[] } // marks: the average in one paper

// Questions 1 to 25 carry 1 mark, 26 to 55 carry 2.
const marksOf = (index: number) => (index < 25 ? 1 : 2);

export function papersOf(coverage: Coverage): Paper[] {
  const papers = new Map<string, Paper>();
  for (const { subject, line, questions } of coverage.lines) {
    for (const q of questions) {
      const [, year, set, number] = /^GATE CSE (\d{4})(?:, Set (\d))?, Question (\d+)$/.exec(q.ref) ?? [];
      if (!year || Number(year) < FIRST) continue;
      const name = set ? `${year} Set ${set}` : year;
      if (LOCKED_PAPERS.includes(name)) continue;
      const paper = papers.get(name) ?? { name, year: Number(year), questions: Array<null>(QUESTIONS).fill(null) };
      papers.set(name, paper);
      if (line !== LINE_NOT_NAMED && q.status !== 'dropped') paper.questions[Number(number) - 1] = { line: `${subject}: ${line}`, status: q.status, url: q.url };
    }
  }
  return [...papers.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// The address of every past question that a topic solves in full, by its number on GATE Overflow.
export function questionPages(steps: Record<string, Step[]>): Map<string, string> {
  return new Map(Object.entries(steps).flatMap(([topic, list]) => list.flatMap((s): Array<[string, string]> => {
    const number = questionOf(s);
    return number ? [[number, `#/topic/${topic}/question/${s.id}`]] : [];
  })));
}

// The page with the short answer of each question that has one.
export function shortAnswerPages(files: Record<string, Topic>): Map<string, string> {
  return new Map(Object.entries(files).flatMap(([topic, file]) => (file.matters?.more ?? []).map((q): [string, string] =>
    [questionNumber(q.url), `#/topic/${topic}/matters/${questionNumber(q.url)}`])));
}

// Where a click on a question goes: into its topic if there is one, otherwise to the question with its official answer.
export function pageOf(q: Pick<PaperQuestion, 'url'>, pages: Map<string, string>): string {
  const number = questionNumber(q.url);
  return pages.get(number) ?? `#/question/${number}`;
}

// Every syllabus line, the one with the most marks first.
export function topicsOf(coverage: Coverage, papers: Paper[]): PaperTopic[] {
  return coverage.lines.filter((l) => l.line !== LINE_NOT_NAMED).map((l) => {
    const line = `${l.subject}: ${l.line}`;
    const perPaper = papers.map((p) => p.questions.filter((q) => q?.line === line).length);
    const marks = papers.reduce((sum, p) => sum + p.questions.reduce((s, q, i) => s + (q?.line === line ? marksOf(i) : 0), 0), 0);
    return { line, subject: l.subject, marks: marks / papers.length, perPaper };
  }).sort((a, b) => b.marks - a.marks);
}

export type Stand = 'new' | 'started' | 'solved';

// Where the sessions of one syllabus line stand. `finished`: every step was answered right, sure and without help.
export interface LineProgress { started: boolean; finished: boolean }

// A question counts as solved only if you finished the topic's sessions here AND this very question is in them.
// So a topic whose second session is not made yet can't look complete.
export function standOf(q: Pick<PaperQuestion, 'status'>, progress: LineProgress | undefined, studiedBefore: boolean): Stand {
  if (progress?.finished && (q.status === 'full' || q.status === 'short')) return 'solved';
  return progress?.started || studiedBefore ? 'started' : 'new';
}
