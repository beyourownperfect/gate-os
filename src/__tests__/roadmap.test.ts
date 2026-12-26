import { expect, it } from 'vitest';
import file from '../../public/coverage.json';
import list from '../../public/questions/list.json';
import type { Coverage } from '../domain/coverage';
import { isRight, keyText, type OfficialQuestion } from '../domain/officialAnswer';
import { LINE_NOT_NAMED, LOCKED_PAPERS, pageOf, papersOf, questionPages, standOf, topicsOf } from '../domain/paper';
import type { Step, Topic } from '../domain/topic';
import { daysUntil, shortNames, studiedOnceNames } from '../domain/roadmap';

const coverage = file as unknown as Coverage;
const lines = coverage.lines.filter((l) => l.line !== LINE_NOT_NAMED).map((l) => `${l.subject}: ${l.line}`);
const papers = papersOf(coverage), topics = topicsOf(coverage, papers);

it('every syllabus line that was asked has a short name, and every short name is a real line', () => {
  const asked = topics.filter((t) => t.marks > 0).map((t) => t.line);
  expect(asked.filter((l) => !shortNames().includes(l))).toEqual([]);
  expect(shortNames().filter((n) => !lines.includes(n))).toEqual([]);
});

it('every line marked as studied once is a real syllabus line', () => {
  expect(studiedOnceNames().filter((n) => !lines.includes(n))).toEqual([]);
});

it('shows the 14 open papers from 2016 to 2026, and only leaves out what the syllabus does not name', () => {
  expect(papers.map((p) => p.name)).toEqual(['2016 Set 1', '2016 Set 2', '2017 Set 1', '2017 Set 2', '2018', '2019', '2020', '2021 Set 1', '2021 Set 2', '2022', '2023', '2024 Set 1', '2024 Set 2', '2026 Set 1']);
  for (const p of papers) {
    const notNamed = coverage.lines.flatMap((l) => l.questions.filter((q) => l.line === LINE_NOT_NAMED || q.status === 'dropped'))
      .filter((q) => q.ref.startsWith(`GATE CSE ${p.name.replace(' Set', ', Set')}, Question`)).length;
    const [check] = [coverage.papers[p.name]];
    expect(check.notFound).toEqual([]);
    expect(p.questions.filter((q) => !q)).toHaveLength(notNamed + check.outOfSyllabus.length);
  }
});

it('adds up to the 85 technical marks of a paper, less what is not in the syllabus', () => {
  const left = papers.flatMap((p) => p.questions.map((q, i) => (q ? 0 : i < 25 ? 1 : 2))).reduce<number>((a, b) => a + b, 0) / papers.length;
  expect(topics.reduce((sum, t) => sum + t.marks, 0)).toBeCloseTo(85 - left);
  expect(topics[0].marks).toBeGreaterThanOrEqual(topics[1].marks);
});

it('calls a question solved only when the sessions are finished and the question is in them', () => {
  const q = (status: 'full' | 'short' | 'missing') => ({ line: 'x', status });
  expect(standOf(q('full'), { started: true, finished: true }, false)).toBe('solved');
  expect(standOf(q('missing'), { started: true, finished: true }, false)).toBe('started');
  expect(standOf(q('full'), { started: true, finished: false }, true)).toBe('started');
  expect(standOf(q('missing'), undefined, true)).toBe('started');
  expect(standOf(q('missing'), undefined, false)).toBe('new');
});

it('counts days by the calendar, not by hours', () => {
  expect(daysUntil('2027-02-06', new Date(2026, 11, 26, 23, 59))).toBe(42);
  expect(daysUntil('2027-02-06', new Date(2027, 1, 6, 8))).toBe(0);
});

it('opens every box: in its topic if it is solved there, otherwise as a question with its official answer', () => {
  const files = import.meta.glob<{ default: Topic }>('../../public/topics/*/topic.json', { eager: true });
  const steps: Record<string, Step[]> = Object.fromEntries(Object.entries(files).map(([path, file]) => [path.split('/').at(-2)!, file.default.steps]));
  const pages = questionPages(steps), questions = list as unknown as Record<string, OfficialQuestion>;
  for (const p of papers) {
    p.questions.forEach((q, i) => {
      if (!q) return;
      const [, kind, id, , step] = pageOf(q, pages).split('/'), name = `GATE CSE ${p.name.replace(' Set', ', Set')}, Question ${i + 1}`;
      expect(kind === 'topic').toBe(q.status === 'full');
      const ref = kind === 'topic' ? steps[id].find((s) => s.id === step)!.q : questions[id].ref;
      expect(ref.replace('Question 0', 'Question ')).toBe(name);
    });
  }
  expect(Object.values(questions).filter((q) => LOCKED_PAPERS.some((name) => q.ref.startsWith(`GATE CSE ${name.replace(' Set', ', Set')},`)))).toEqual([]);
});

it('has a picture for every question', () => {
  const pictures = Object.keys(import.meta.glob('../../public/questions/*.webp')).map((path) => path.split('/').at(-1)!.replace('.webp', ''));
  expect(pictures.sort()).toEqual(Object.keys(list).sort());
});

it('marks an answer by the official key', () => {
  const range = { kind: 'number' as const, ranges: [[13.3, 13.3], [13.5, 13.6]] as Array<[number, number]> };
  expect([13.3, 13.4, 13.55].map((n) => isRight(range, n))).toEqual([true, false, true]);
  expect(keyText(range)).toBe('13.3, or 13.5 to 13.6');
  const many = { kind: 'many' as const, a: [1, 2] };
  expect([[2, 1], [1], [1, 2, 3]].map((a) => isRight(many, a))).toEqual([true, false, false]);
  expect(isRight({ kind: 'all' }, [0])).toBe(true);
});
