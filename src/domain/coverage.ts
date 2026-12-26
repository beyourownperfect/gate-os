// What coverage.json holds. tools/coverage.py makes it; nothing in it is typed by hand.

export type QuestionStatus = 'full' | 'short' | 'missing' | 'extra';

export interface CoverageQuestion {
  id: string;
  ref: string;
  recent: boolean; // a GATE CSE paper since 2016
  url: string;
  status: QuestionStatus; // 'extra': older, or from another paper, and not in a topic yet
  locked?: boolean; // kept unseen for a mock paper
}
export interface CoverageLine { subject: string; line: string; questions: CoverageQuestion[] }
export interface PaperCheck {
  found: number;
  notFound: number[];
  outOfSyllabus: string[];
  aptitude: number;
  aptitudeNotFound: number[];
}
export interface Coverage { made: string; lines: CoverageLine[]; papers: Record<string, PaperCheck> }

export interface Tally { full: number; short: number; missing: number; extra: number; recent: number; all: number }

export function tally(questions: CoverageQuestion[]): Tally {
  const n = (s: QuestionStatus) => questions.filter((q) => q.status === s).length;
  return {
    full: n('full'), short: n('short'), missing: n('missing'), extra: n('extra'),
    recent: questions.filter((q) => q.recent).length, all: questions.length,
  };
}
