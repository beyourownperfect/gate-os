import { expect, it } from 'vitest';
import file from '../../public/coverage.json';
import type { Coverage } from '../domain/coverage';
import { daysUntil, ROADMAP, studiedOnceNames } from '../domain/roadmap';

const coverage = file as unknown as Coverage;

it('every syllabus subject is on the roadmap once', () => {
  const parts = ROADMAP.flatMap((s) => s.parts);
  expect([...parts].sort()).toEqual([...new Set(coverage.lines.map((l) => l.subject))].sort());
});

it('every line marked as studied once is a real syllabus line', () => {
  const names = new Set(coverage.lines.map((l) => `${l.subject}: ${l.line}`));
  expect(studiedOnceNames().filter((n) => !names.has(n))).toEqual([]);
});

it('counts days by the calendar, not by hours', () => {
  expect(daysUntil('2027-02-06', new Date(2026, 11, 26, 23, 59))).toBe(42);
  expect(daysUntil('2027-02-06', new Date(2027, 1, 6, 8))).toBe(0);
});
