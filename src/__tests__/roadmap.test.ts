import { expect, it } from 'vitest';
import file from '../../public/coverage.json';
import type { Coverage } from '../domain/coverage';
import { LINE_NOT_NAMED, pageOf, papersOf, questionPages, standOf, topicsOf } from '../domain/paper';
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

it('shows the 13 papers from 2016 to 2024, and only leaves out what the syllabus does not name', () => {
  expect(papers.map((p) => p.name)).toEqual(['2016 Set 1', '2016 Set 2', '2017 Set 1', '2017 Set 2', '2018', '2019', '2020', '2021 Set 1', '2021 Set 2', '2022', '2023', '2024 Set 1', '2024 Set 2']);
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

it('opens every question that is solved in full from its own box, and nothing else', () => {
  const files = import.meta.glob<{ default: Topic }>('../../public/topics/*/topic.json', { eager: true });
  const steps: Record<string, Step[]> = Object.fromEntries(Object.entries(files).map(([path, file]) => [path.split('/').at(-2)!, file.default.steps]));
  const pages = questionPages(steps);
  const boxes = papers.flatMap((p) => p.questions.flatMap((q, i) => (q ? [{ p, i, q, page: pageOf(q, pages) }] : [])));
  expect(boxes.filter((b) => Boolean(b.page) !== (b.q.status === 'full'))).toEqual([]);
  expect(boxes.filter((b) => b.page).length).toBeGreaterThan(0);
  for (const { p, i, page } of boxes.filter((b) => b.page)) {
    const [, , topic, , id] = page!.split('/');
    const { q } = steps[topic].find((s) => s.id === id)!;
    expect(q).toBe(`GATE CSE ${p.name.replace(' Set', ', Set')}, Question ${i + 1}`);
  }
});

it('keeps a question closed when it is locked for a mock', () => {
  const q = { line: 'x', status: 'full' as const, url: 'https://gateoverflow.in/12/x' }, pages = new Map([['12', '#/topic/x/question/y']]);
  expect(pageOf({ ...q, locked: true }, pages)).toBeUndefined();
  expect(pageOf({ ...q, locked: false }, pages)).toBe('#/topic/x/question/y');
});
