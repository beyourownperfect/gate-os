import { describe, expect, it } from 'vitest';
import { dayOf, marksOf, paragraphsOf, placeMarks, snap, type Mark } from '../domain/marks';
import { mergeLogs, type LogEntry } from '../domain/log';
import type { Step } from '../domain/topic';

const text = 'The commit is the line. After it, keep the change.';
let n = 0;
const base = (day: number) => ({ id: `e${n}`, at: new Date(2026, 11, day, 12, 0, n++).toISOString(), topic: 't', step: 'a', attempt: 'v', text });
const mark = (day: number, from: number, to: number): LogEntry => ({ ...base(day), kind: 'mark', from, to });
const unmark = (day: number, from: number, to: number): LogEntry => ({ ...base(day), kind: 'unmark', from, to });
const recall = (day: number, kind: 'remembered' | 'notYet'): LogEntry => ({ ...base(day), kind });
const day = (d: number) => dayOf(new Date(2026, 11, d, 12));

describe('selecting words', () => {
  it('takes whole words and leaves spaces out', () => {
    expect(snap(text, 5, 9)).toEqual([4, 10]);
    expect(snap(text, 3, 11)).toEqual([4, 10]);
    expect(snap(text, 3, 4)).toBeNull();
    expect(snap('r1(X) w1(X)', 0, 5)).toEqual([0, 5]);
  });
});

describe('highlights from the log', () => {
  it('joins highlights that touch, and removes one at a time', () => {
    const log = [mark(1, 4, 10), mark(1, 31, 35)];
    expect(marksOf(log)[0].ranges).toEqual([[4, 10], [31, 35]]);
    expect(marksOf([...log, mark(1, 8, 33)])[0].ranges).toEqual([[4, 35]]);
    expect(marksOf([...log, unmark(1, 4, 10)])[0].ranges).toEqual([[31, 35]]);
    expect(marksOf([...log, unmark(1, 4, 10), unmark(1, 31, 35)])).toEqual([]);
  });

  it('comes back after 2, 7 and 21 days, and today when forgotten or marked again', () => {
    const log = [mark(1, 4, 10)], due = () => marksOf(log)[0].due;
    expect(due()).toBe(day(1));
    log.push(recall(1, 'remembered')); expect(due()).toBe(day(3));
    log.push(recall(3, 'remembered')); expect(due()).toBe(day(10));
    log.push(recall(10, 'remembered')); expect(due()).toBe(day(31));
    log.push(recall(31, 'remembered')); expect(due()).toBe(day(31) + 21);
    log.push(recall(31, 'notYet')); expect(due()).toBe(day(31));
    log.push(recall(31, 'remembered')); expect(due()).toBe(day(33));
  });

  it('keeps every highlight when two copies of the log are put together', () => {
    const one = mark(1, 4, 10), two = mark(2, 31, 35);
    expect(marksOf(mergeLogs([one], [two, one]))[0].ranges).toEqual([[4, 10], [31, 35]]);
  });
});

describe('after a note was edited', () => {
  const at = (ranges: Mark['ranges']): Mark => ({ topic: 't', step: 'a', text, ranges, remembered: 0, due: 1 });
  const places = (m: Mark, paragraphs: string[]) => placeMarks([m], paragraphs).at.map((p) => [p.paragraph, p.from, p.to]);
  it('finds the words again', () => {
    expect(places(at([[4, 22]]), ['x', text])).toEqual([[1, 4, 22]]);
    expect(places(at([[4, 22]]), ['Remember: the commit is the line.'])).toEqual([[0, 14, 32]]);
    expect(places(at([[34, 38]]), ['Do not keep it. After it, keep the change!'])).toEqual([[0, 26, 30]]);
  });
  it('says so when they are gone, or when one short word could be anywhere', () => {
    expect(placeMarks([at([[4, 22]])], ['Something else']).lost).toHaveLength(1);
    expect(placeMarks([at([[34, 38]])], ['You can keep going']).lost).toHaveLength(1);
  });
  it('knows the paragraphs of a note', () => {
    expect(paragraphsOf({ k: 'say', pts: ['a'], text: ['b'], code: 'c' } as Step)).toEqual(['a', 'b', 'c']);
  });
});
