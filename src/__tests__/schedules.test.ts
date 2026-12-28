import { describe, expect, it } from 'vitest';
import { conflicts, isSerial, parseOps, recovery, serialOrders, swapUp, viewOrders } from '../domain/schedules';
import { locate } from '../domain/cells';
import file from '../../public/topics/transactions/topic.json';
import type { ScheduleExample, Topic } from '../domain/topic';

const topic = file as unknown as Topic;

describe('schedules', () => {
  it('agrees with the Python script that made the topic, for every schedule in it', () => {
    const examples: ScheduleExample[] = topic.steps.flatMap((s) => [...(s.sched ?? []), ...(s.vs ?? [])]);
    expect(examples.length).toBeGreaterThan(20);
    for (const x of examples) {
      const ops = parseOps(x.ops), r = recovery(ops);
      expect(serialOrders(ops), x.ops).toEqual(x.want!.orders);
      expect(viewOrders(ops), x.ops).toEqual(x.want!.view);
      expect([r.recoverable, r.cascadeless, r.strict], x.ops).toEqual(x.want!.rec);
    }
  });

  it('two reads never conflict, and conflicting neighbours may not swap', () => {
    expect(conflicts(parseOps('r1(x) r2(x)'))).toEqual([]);
    const ops = parseOps('r1(x) w2(x)');
    expect(swapUp(ops, 1).ops).toBe(ops);
    expect(isSerial(parseOps('r1(x) r2(x) w1(x)'))).toBe(false);
  });
});

describe('cells of an array', () => {
  const grid = { rows: 3, cols: 4, base: 100, size: 4, r0: 0, c0: 0, tri: false, one: false, val: null, sel: [0, 0], order: 'row' } as const;
  it('counts full rows or full columns first', () => {
    expect(locate({ ...grid, sel: [0, 0] }, 1, 2, false)).toEqual({ before: 6, address: 124 });
    expect(locate({ ...grid, sel: [0, 0] }, 1, 2, true)).toEqual({ before: 7, address: 128 });
  });
});
