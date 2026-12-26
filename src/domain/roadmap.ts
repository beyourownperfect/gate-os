// The order of study, from the build plan of 26 December 2026. Aptitude has its own section on the Coverage page.
// marks: average for 2024 to 2026 from the ProSyllabus count, because GATE does not publish them.
// hours: Claude's estimate for the core of the subject, not a measurement.

export interface RoadmapSubject {
  name: string;
  parts: string[]; // the subjects of the coverage list that belong to it
  when: string;
  marks: number;
  hours: number;
  note: string;
}

export const ROADMAP: RoadmapSubject[] = [
  { name: 'Databases', parts: ['Databases'], when: 'Week 1', marks: 7.5, hours: 6, note: 'Transactions, indexing and tuple calculus remain' },
  { name: 'Digital Logic', parts: ['Digital Logic'], when: 'Week 1', marks: 7.3, hours: 10, note: 'Boolean algebra started' },
  { name: 'C Programming and Data Structures', parts: ['Programming in C', 'Data Structures'], when: 'Weeks 1 to 2', marks: 10.2, hours: 12, note: 'C, arrays and linked lists done once' },
  { name: 'Operating Systems', parts: ['Operating Systems'], when: 'Week 2', marks: 8, hours: 14, note: 'Processes and threads half done' },
  { name: 'Computer Networks', parts: ['Computer Networks'], when: 'Weeks 2 to 3', marks: 7.8, hours: 10, note: 'Handwritten notes for most' },
  { name: 'Algorithms', parts: ['Algorithms'], when: 'Week 3', marks: 8, hours: 14, note: 'Asymptotic basics seen once' },
  { name: 'Computer Organization and Architecture', parts: ['Computer Organization'], when: 'Weeks 3 to 4', marks: 9.2, hours: 14, note: 'New, core topics only' },
  { name: 'Theory of Computation', parts: ['Theory of Computation'], when: 'Week 4', marks: 6.8, hours: 12, note: 'Regular languages need recovery' },
  { name: 'Engineering and Discrete Mathematics', parts: ['Engineering Mathematics', 'Discrete Mathematics'], when: 'Weekends', marks: 13.7, hours: 20, note: 'Partial notes' },
  { name: 'Compiler Design', parts: ['Compiler Design'], when: 'Reserve', marks: 6.5, hours: 12, note: 'Only if you get ahead' },
];

// Studied once before this app, as Sandeep said on 26 December 2026. Not revised, so they need recovery.
const STUDIED_ONCE = new Set([
  'Databases: Relational algebra', 'Databases: SQL', 'Databases: Normal forms',
  'Digital Logic: Boolean algebra',
  'Programming in C: Programming in C', 'Data Structures: Arrays', 'Data Structures: Linked lists',
  'Operating Systems: System calls, processes, threads',
  'Computer Networks: Layering and switching', 'Computer Networks: Data link layer: error detection, medium access, Ethernet',
  'Computer Networks: Routing: distance vector and link state', 'Computer Networks: TCP flow and congestion control, sockets', 'Computer Networks: DNS and HTTP',
  'Algorithms: Asymptotic time and space complexity',
  'Theory of Computation: Regular expressions and finite automata',
  'Discrete Mathematics: Propositional and first order logic',
  'Discrete Mathematics: Combinatorics: counting, recurrences, generating functions',
]);
export const studiedOnce = (subject: string, line: string): boolean => STUDIED_ONCE.has(`${subject}: ${line}`);
export const studiedOnceNames = (): string[] => [...STUDIED_ONCE];

export const EXAM_DAY = '2027-02-06';

export function daysUntil(day: string, now: Date): number {
  const [y, m, d] = day.split('-').map(Number);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - today) / 86_400_000);
}
