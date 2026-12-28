import { describe, expect, it } from 'vitest';
import { countSteps, grade, mergeLogs, nextStep, resultsByQuestion, seenBefore, topicState, type Answered, type LogEntry } from '../domain/log';
import { countsText, gapLine, gapText, paperGaps, topicGaps } from '../domain/gaps';
import { rightNumber, type Step } from '../domain/topic';

let clock = 0;
const base = (step: string, attempt = `a${clock}`) => ({ id: `e${clock}`, at: new Date(1e12 + 1000 * clock++).toISOString(), topic: 't', step, attempt });
const answer = (step: string, more: Partial<Answered> = {}): LogEntry =>
  ({ ...base(step), kind: 'answer', answer: [0], right: true, sure: true, helped: false, seen: false, seconds: 30, mode: 'session', ...more });
const cause = (step: string, brokeAt: string | null, why = ''): LogEntry => ({ ...base(step), kind: 'cause', brokeAt, why });

const steps = [
  { k: 'say', id: 'idea', q: 'What is an array?', pts: ['a', 'b'] },
  { k: 'pyq', id: 'q1', q: 'GATE CSE 2015, Question 7', opts: ['w', 'x', 'y', 'z'], a: 2, needs: ['idea'], url: 'https://gateoverflow.in/11/x' },
  { k: 'pyq', id: 'q2', q: 'GATE CSE 2017, Question 8', ans: 5, needs: ['idea'], url: 'https://gateoverflow.in/12/x' },
] as unknown as Step[];

describe('the status you set yourself', () => {
  const status = (step: string, to: 'ok' | 'again' | 'gap' | 'none', question = '11'): LogEntry => ({ ...base(step), kind: 'status', status: to, question });

  it('overrules an answer, and a later answer overrules it', () => {
    const log = [answer('q1', { question: '11' }), status('q1', 'gap')];
    expect(resultsByQuestion(log).get('11')).toBe('gap');
    expect(topicState(log, 't').results.q1).toBe('gap');
    expect(topicGaps(steps, topicState(log, 't')).map((g) => g.step)).toEqual(['q1']);
    expect(resultsByQuestion([...log, answer('q1', { question: '11' })]).get('11')).toBe('ok');
    expect(resultsByQuestion([...log, status('q1', 'none')]).has('11')).toBe(false);
    expect(topicState([...log, status('q1', 'none')], 't').results).toEqual({});
  });

  it('keeps a question in the gaps until it is completely understood', () => {
    const said = (level: number): LogEntry => ({ ...base('q1'), kind: 'understood', level });
    const log = [answer('q1'), said(3)], gaps = topicGaps(steps, topicState(log, 't'));
    expect(gaps).toHaveLength(1);
    expect(gapLine(gaps[0])).toContain('I said: What does this even mean?');
    expect(topicGaps(steps, topicState([...log, said(0)], 't'))).toEqual([]);
  });
});

describe('where a step stands', () => {
  it('counts only a right, sure and unaided answer as known', () => {
    expect(grade({ right: true, sure: true, helped: false })).toBe('ok');
    expect(grade({ right: true, sure: false, helped: false })).toBe('again');
    expect(grade({ right: true, sure: true, helped: true })).toBe('again');
    expect(grade({ right: false, sure: true, helped: false })).toBe('gap');
  });

  it('uses the latest answer, and keeps topics apart', () => {
    const log = [answer('q1'), answer('q1', { right: false }), { ...answer('q1'), topic: 'other' }];
    expect(topicState(log, 't').results).toEqual({ q1: 'gap' });
    expect(topicState(log, 'other').results).toEqual({ q1: 'ok' });
  });

  it('opens an idea again when it broke down in a question, until it is explained once more', () => {
    const log = [answer('idea'), answer('q1', { right: false }), cause('q1', 'idea')];
    expect(topicState(log, 't').results.idea).toBe('gap');
    expect(topicState([...log, answer('idea')], 't').results.idea).toBe('ok');
  });

  it('knows a question was seen in any list, but not because of the visit itself', () => {
    const log: LogEntry[] = [{ ...base('', 'v1'), kind: 'opened', topic: 'coverage', question: '11' }];
    expect(seenBefore(log, '11', 'v2')).toBe(true);
    expect(seenBefore(log, '11', 'v1')).toBe(false);
    expect(seenBefore(log, '12', 'v2')).toBe(false);
  });

  it('skips known steps only when going through gaps', () => {
    expect(nextStep(steps, { q1: 'ok' }, 0, false)).toBe(1);
    expect(nextStep(steps, { q1: 'ok' }, 0, true)).toBe(2);
    expect(countSteps(steps, { idea: 'ok', q1: 'again' })).toEqual({ explained: 1, toExplain: 1, solved: 0, toSolve: 2 });
  });
});

describe('the gap list', () => {
  it('says what was answered, whether it was sure, where it broke and why', () => {
    const log = [answer('q1', { right: false, answer: [0] }), cause('q1', 'idea', 'I rushed')];
    expect(topicGaps(steps, topicState(log, 't')).map(gapLine)).toEqual([
      'What is an array? I could not explain all of it.',
      'GATE CSE 2015, Question 7. Missed. I answered A and was sure. The answer is C. Broke at: What is an array? Why: I rushed',
    ]);
  });

  it('drops a line when the step is answered well, and a doubt when it is cleared', () => {
    const doubt = (text: string): LogEntry => ({ ...base('q2'), kind: 'doubt', text });
    const log = [answer('q2', { right: false, answer: 4 }), answer('q2', { answer: 5 }), doubt('Why 5?')];
    expect(topicGaps(steps, topicState(log, 't')).map(gapLine)).toEqual(['GATE CSE 2017, Question 8. Doubt: Why 5?']);
    expect(topicGaps(steps, topicState([...log, doubt('')], 't'))).toEqual([]);
  });

  it('puts all topics in one text', () => {
    const counts = { explained: 1, toExplain: 2, solved: 0, toSolve: 3 };
    expect(gapText('2 January', [{ name: 'Arrays', summary: countsText(counts), gaps: [{ step: 'x', title: 'What is x?', kind: 'unsure' }, { step: 'y', title: 'y', kind: 'missed', explain: true }] }])).toBe('My gaps, 2 January\n\nArrays. Explained 1 of 2, solved 0 of 3.\n1. What is x? Right, but not sure or with help.\n2. y. I could not explain all of it.');
  });
});

it('merging two copies of a log loses and doubles nothing', () => {
  const a = answer('q1'), b = answer('q2'), c = answer('idea');
  expect(mergeLogs([a, b], [b, c]).map((e) => e.id)).toEqual([a.id, b.id, c.id]);
});

it('lists questions from the papers until they are right, sure and unaided', () => {
  const questions = {
    12: { ref: 'GATE CSE 2018, Question 3', w: 1, h: 1, kind: 'one' as const, a: [2] },
    13: { ref: 'GATE CSE 2018, Question 50', w: 1, h: 1, kind: 'number' as const, ranges: [[219, 219]] as Array<[number, number]> },
  };
  const log = [answer('12', { answer: [0], right: false }), cause('12', null, 'misread it'), answer('13', { answer: 219, sure: false })];
  expect(paperGaps(questions, topicState(log, 't'), new Map([['12', { ref: 'GATE CSE 2019, Question 12', topic: 'Parsing', url: '' }]])).map(gapLine)).toEqual([
    'GATE CSE 2018, Question 3 (Parsing). Missed. I answered A and was sure. The answer is C. Why: misread it',
    'GATE CSE 2018, Question 50. Right, but not sure or with help.',
  ]);
  // Extra practice has no official answer here. A mistake you marked yourself is listed, and opens where the question is.
  const extra = paperGaps({}, topicState([{ ...base('77'), kind: 'status', status: 'gap', question: '77' }], 't'), new Map([['77', { ref: 'GATE IT 2006, Question 31', topic: 'Cache', url: 'https://gateoverflow.in/77' }]]));
  expect(extra).toMatchObject([{ step: '77', kind: 'missed', url: 'https://gateoverflow.in/77' }]);
  expect(paperGaps(questions, topicState([...log, answer('12', { answer: [2] }), answer('13', { answer: 219 })], 't'), new Map())).toEqual([]);
});

describe('a number answer', () => {
  it('is right when it equals the answer, or lies in the official range', () => {
    const ranged = { ans: 87.11, accept: [[86.5, 89.5]] as Array<[number, number]> };
    expect([87.11, 86.5, 89.34, 89.5].map((n) => rightNumber(ranged, n))).toEqual([true, true, true, true]);
    expect([86.4, 90, undefined].map((n) => rightNumber(ranged, n))).toEqual([false, false, false]);
    expect([320, 321].map((n) => rightNumber({ ans: 320 }, n))).toEqual([true, false]);
  });
});
