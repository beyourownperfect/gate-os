// What coverage.json holds. tools/coverage.py makes it; nothing in it is typed by hand.

export type QuestionStatus = 'full' | 'short' | 'missing' | 'extra' | 'dropped';

export interface CoverageQuestion {
  id: string;
  ref: string;
  recent: boolean; // a GATE CSE paper since 2016
  url: string;
  status: QuestionStatus; // 'extra': older, or from another paper, and not in a topic yet. 'dropped': the 2027 syllabus no longer names it, so it is never a gap
  note?: string; // what the 2027 syllabus no longer names in it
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
// Aptitude, 2015 to 2026. A section of its own: it never counts in the 12 subjects.
export interface AptitudeQuestion { id: string; ref: string; url: string; kind: 'paper' | 'locked' | 'extra' }
export interface AptitudeLine { line: string; often: string[]; questions: AptitudeQuestion[] }
export interface Coverage { made: string; lines: CoverageLine[]; aptitude: AptitudeLine[]; papers: Record<string, PaperCheck> }

export interface Tally { full: number; short: number; missing: number; extra: number; recent: number; all: number }

export function tally(questions: CoverageQuestion[]): Tally {
  const n = (s: QuestionStatus) => questions.filter((q) => q.status === s).length;
  return {
    full: n('full'), short: n('short'), missing: n('missing'), extra: n('extra'),
    recent: questions.filter((q) => q.recent && q.status !== 'dropped').length, all: questions.length,
  };
}
