export const DEFAULT_SUBJECT_NAMES = [
  'C Programming',
  'Data Structures',
  'Algorithms',
  'Digital Logic',
  'Engineering Mathematics',
  'Operating Systems',
  'DBMS',
  'Computer Networks',
  'Theory of Computation',
  'Compiler Design',
  'Computer Organization and Architecture',
  'Discrete Mathematics',
] as const;

const SHORT_LABELS: Record<string, string> = {
  'C Programming': 'C Prog',
  'Data Structures': 'DS',
  Algorithms: 'Algo',
  'Digital Logic': 'DL',
  'Engineering Mathematics': 'Eng Math',
  'Operating Systems': 'OS',
  DBMS: 'DBMS',
  'Computer Networks': 'CN',
  'Theory of Computation': 'TOC',
  'Compiler Design': 'CD',
  'Computer Organization and Architecture': 'COA',
  'Discrete Mathematics': 'DM',
  'Programming and Data Structures': 'P&DS',
};

export function shortSubjectName(name: string | undefined | null): string {
  if (!name) return 'All';
  return SHORT_LABELS[name] || name;
}
