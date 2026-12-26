import { describe, expect, it } from 'vitest';
import {
  buildExamPunchCard,
  buildQueue,
  dueDate,
  getNoteRevisionStats,
  getTomorrowPreview,
  getTopicStatus,
  isCorrect,
  isNoteDueForRevision,
  noteDueDate,
  safeUrl,
  shouldClearMistake,
} from '../domain/study';
import type { Attempt, Mistake, Note, NoteRevision, Question } from '../types/models';

const ts = '2026-12-24T10:00:00.000Z';

describe('question scheduling (1 / 3 / 7 / 21 / 45)', () => {
  it('resets wrong answers and guesses to 1 day (stage 0)', () => {
    expect(dueDate(3, 'wrong', 'Solid', '2026-12-24')).toMatchObject({
      stage: 0,
      days: 1,
      dueAt: '2026-12-25',
    });
    expect(dueDate(2, 'correct', 'Guess', '2026-12-24')).toMatchObject({
      stage: 0,
      days: 1,
      dueAt: '2026-12-25',
    });
  });

  it('schedules Shaky answers to 3 days (stage 1)', () => {
    expect(dueDate(0, 'correct', 'Shaky', '2026-12-24')).toMatchObject({
      stage: 1,
      days: 3,
      dueAt: '2026-12-27',
    });
  });

  it('progresses repeated Solid reviews through 7, 21, and 45 days', () => {
    const first = dueDate(0, 'correct', 'Solid', '2026-12-24');
    expect(first).toMatchObject({ stage: 2, days: 7, dueAt: '2026-12-31' });

    const second = dueDate(first.stage, 'correct', 'Solid', '2026-12-31');
    expect(second).toMatchObject({ stage: 3, days: 21, dueAt: '2027-01-21' });

    const third = dueDate(second.stage, 'correct', 'Solid', '2027-01-21');
    expect(third).toMatchObject({ stage: 4, days: 45, dueAt: '2027-03-07' });

    const fourth = dueDate(third.stage, 'correct', 'Solid', '2027-03-07');
    expect(fourth).toMatchObject({ stage: 4, days: 45 });
  });

  it('caps due date to one day before examDate', () => {
    const result = dueDate(3, 'correct', 'Solid', '2027-01-20', '2027-02-06');
    expect(result.dueAt).toBe('2027-02-05');
  });
});

describe('answer matching', () => {
  it('returns null when no answer key is stored', () => {
    expect(isCorrect('MCQ', 'A', '')).toBeNull();
    expect(isCorrect('NAT', '42', undefined)).toBeNull();
  });

  it('matches MCQ case-insensitively', () => {
    expect(isCorrect('MCQ', 'b', 'B')).toBe(true);
    expect(isCorrect('MCQ', 'A', 'B')).toBe(false);
  });

  it('matches MSQ regardless of order or separator', () => {
    expect(isCorrect('MSQ', ['C', 'A'], 'A, C')).toBe(true);
    expect(isCorrect('MSQ', ['A'], 'A C')).toBe(false);
  });

  it('matches NAT exact numbers and inclusive ranges', () => {
    expect(isCorrect('NAT', '42', '42')).toBe(true);
    expect(isCorrect('NAT', '1.55', '1.5-1.6')).toBe(true);
    expect(isCorrect('NAT', '1.7', '1.5 to 1.6')).toBe(false);
    expect(isCorrect('NAT', 'abc', '42')).toBe(false);
  });
});

describe('topic status & mistake clearing', () => {
  const q: Question = {
    id: 'q1',
    subjectId: 's1',
    topicId: 't1',
    type: 'MCQ',
    createdAt: ts,
    updatedAt: ts,
  };

  it('computes Not started, Studied, Practised, and Retained', () => {
    expect(getTopicStatus([q], [], []).status).toBe('Not started');

    const wrongAttempt: Attempt = {
      id: 'a1',
      questionId: 'q1',
      answer: 'A',
      correct: false,
      confidence: 'Guess',
      seconds: 30,
      createdAt: '2026-12-20T10:00:00Z',
      updatedAt: ts,
    };
    expect(getTopicStatus([q], [wrongAttempt], []).status).toBe('Studied');

    const day1: Attempt = { ...wrongAttempt, id: 'a2', correct: true, createdAt: '2026-12-21T10:00:00Z' };
    const day1Again: Attempt = { ...wrongAttempt, id: 'a3', correct: true, createdAt: '2026-12-21T15:00:00Z' };
    expect(getTopicStatus([q], [day1, day1Again], []).status).toBe('Practised');

    const day2: Attempt = { ...wrongAttempt, id: 'a4', correct: true, createdAt: '2026-12-22T10:00:00Z' };
    expect(getTopicStatus([q], [day1, day2], []).status).toBe('Retained');

    const openMistake: Mistake = {
      id: 'm1',
      questionId: 'q1',
      category: 'Concept gap',
      missedAt: '2026-12-20',
      dueAt: '2026-12-21',
      correctRetryDays: [],
      clearedAt: null,
      createdAt: ts,
      updatedAt: ts,
    };
    expect(getTopicStatus([q], [day1, day2], [openMistake]).status).toBe('Practised');
  });

  it('clears mistakes only after 2 different retry days', () => {
    expect(shouldClearMistake(['2026-12-24', '2026-12-24'])).toBe(false);
    expect(shouldClearMistake(['2026-12-24', '2026-12-25'])).toBe(true);
  });
});

describe('concept-note revisions and queue', () => {
  const note: Note = {
    id: 'n1',
    conceptId: 'c1',
    topicId: 't1',
    title: 'Paging notes',
    url: 'https://sites.google.com/view/paging',
    createdAt: ts,
    updatedAt: ts,
  };

  it('counts incomplete and complete revisions separately and tracks due status', () => {
    const rev1: NoteRevision = {
      id: 'r1',
      noteId: 'n1',
      conceptId: 'c1',
      topicId: 't1',
      outcome: 'incomplete',
      reviewedAt: '2026-12-23T10:00:00Z',
      createdAt: ts,
      updatedAt: ts,
    };
    const rev2: NoteRevision = {
      ...rev1,
      id: 'r2',
      outcome: 'complete',
      reviewedAt: '2026-12-24T10:00:00Z',
    };

    const stats = getNoteRevisionStats('n1', [rev1, rev2]);
    expect(stats.incompleteCount).toBe(1);
    expect(stats.completeCount).toBe(1);
    expect(stats.history[0].id).toBe('r2');

    expect(isNoteDueForRevision(note, [], '2026-12-24')).toBe(true);
    expect(isNoteDueForRevision(note, [rev1], '2026-12-23')).toBe(false);
    expect(isNoteDueForRevision(note, [rev1], '2026-12-24')).toBe(true);
    expect(isNoteDueForRevision(note, [rev1, rev2], '2026-12-25')).toBe(false);
    expect(isNoteDueForRevision(note, [rev1, rev2], '2026-12-27')).toBe(true);
  });

  it('schedules note revisions with teach-back retention tiers (1 / 3 / 7 / 21 / 45)', () => {
    expect(noteDueDate(0, 'incomplete', undefined, '2026-12-24')).toMatchObject({
      stage: 0,
      days: 1,
      nextReviewAt: '2026-12-25',
    });
    expect(noteDueDate(2, 'complete', 'fuzzy', '2026-12-24')).toMatchObject({
      stage: 0,
      days: 1,
      nextReviewAt: '2026-12-25',
    });
    expect(noteDueDate(0, 'complete', 'partial', '2026-12-24')).toMatchObject({
      stage: 1,
      days: 3,
      nextReviewAt: '2026-12-27',
    });
    const t1 = noteDueDate(0, 'complete', 'teach', '2026-12-24');
    expect(t1).toMatchObject({ stage: 2, days: 7, nextReviewAt: '2026-12-31' });
    const t2 = noteDueDate(t1.stage, 'complete', 'teach', '2026-12-31');
    expect(t2).toMatchObject({ stage: 3, days: 21, nextReviewAt: '2027-01-21' });
    const t3 = noteDueDate(t2.stage, 'complete', 'teach', '2027-01-21');
    expect(t3).toMatchObject({ stage: 4, days: 45, nextReviewAt: '2027-03-07' });

    const teachRev: NoteRevision = {
      id: 'rt',
      noteId: 'n1',
      conceptId: 'c1',
      topicId: 't1',
      outcome: 'complete',
      retention: 'teach',
      stage: 2,
      nextReviewAt: '2026-12-31',
      reviewedAt: '2026-12-24T12:00:00Z',
      createdAt: ts,
      updatedAt: ts,
    };
    expect(getNoteRevisionStats('n1', [teachRev]).status).toBe('Teach-ready');
  });

  it('includes due concept notes in the Today queue', () => {
    const queue = buildQueue({
      minutes: 25,
      questions: [],
      attempts: [],
      cards: [],
      mistakes: [],
      notes: [note],
      noteRevisions: [],
      today: '2026-12-24',
    });
    expect(queue).toHaveLength(1);
    expect(queue[0].kind).toBe('note');
    expect(queue[0].noteId).toBe('n1');
  });

  it('validates external URLs safely', () => {
    expect(safeUrl('https://sites.google.com/view/test')).toBe('https://sites.google.com/view/test');
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('not a url')).toBeNull();
  });

  it('builds a 42-day exam punch card and tomorrow preview', () => {
    const card = buildExamPunchCard(
      [
        {
          id: 'e1',
          type: 'question',
          completedAt: '2026-12-26T09:00:00Z',
          createdAt: ts,
          updatedAt: ts,
        },
        {
          id: 'e2',
          type: 'note',
          completedAt: '2026-12-25T09:00:00Z',
          createdAt: ts,
          updatedAt: ts,
        },
      ],
      '2026-12-26',
      '2027-02-06',
      42,
    );
    expect(card.days).toHaveLength(42);
    expect(card.stampedCount).toBe(2);
    expect(card.days.find((d) => d.isToday)?.stamped).toBe(true);

    const tomorrow = getTomorrowPreview({
      questions: [
        {
          id: 'q1',
          subjectId: 's1',
          topicId: null,
          type: 'MCQ',
          nextReviewAt: '2026-12-27T12:00:00Z',
          createdAt: ts,
          updatedAt: ts,
        },
      ],
      notes: [],
      noteRevisions: [],
      mistakes: [],
      cards: [],
      subjects: [{ id: 's1', name: 'OS' }],
      today: '2026-12-26',
    });
    expect(tomorrow.count).toBe(1);
    expect(tomorrow.subjectIds).toEqual(['s1']);
  });
});
