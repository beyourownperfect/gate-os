import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  addRecord,
  closeDatabase,
  deleteAssetsByIds,
  deleteQuestionTransactional,
  deleteTopicTransactional,
  getAll,
  openDatabase,
  saveQuestionScreenshots,
} from '../data/db';
import { exportBackup, restoreBackup } from '../data/backup';

describe('IndexedDB repository and screenshot lifecycle', () => {
  beforeEach(async () => {
    await openDatabase(`gate-os-test-${crypto.randomUUID()}`);
  });

  afterEach(() => {
    closeDatabase();
  });

  it('adds, removes a single screenshot, and deletes a question with its linked records', async () => {
    const subjects = await getAll('subjects');
    const q = await addRecord('questions', {
      subjectId: subjects[0].id,
      topicId: null,
      type: 'MCQ',
    });

    const f1 = new File([new Uint8Array([1, 2, 3])], 'one.png', { type: 'image/png' });
    const f2 = new File([new Uint8Array([4, 5, 6])], 'two.png', { type: 'image/png' });
    const [a1, a2] = await saveQuestionScreenshots(q.id, [f1, f2]);
    expect((await getAll('assets')).length).toBe(2);

    // Removing one screenshot must remove only that screenshot.
    await deleteAssetsByIds([a1.id]);
    const remaining = await getAll('assets');
    expect(remaining.length).toBe(1);
    expect(remaining[0].id).toBe(a2.id);

    await addRecord('attempts', {
      questionId: q.id,
      answer: 'A',
      correct: false,
      confidence: 'Guess',
      seconds: 20,
    });
    await addRecord('mistakes', {
      questionId: q.id,
      category: 'Concept gap',
      missedAt: '2026-12-24',
      dueAt: '2026-12-25',
      correctRetryDays: [],
      clearedAt: null,
    });

    await deleteQuestionTransactional(q.id);
    expect((await getAll('questions')).length).toBe(0);
    expect((await getAll('assets')).length).toBe(0);
    expect((await getAll('attempts')).length).toBe(0);
    expect((await getAll('mistakes')).length).toBe(0);
  });

  it('detaches questions and notes when deleting a topic without leaving orphans', async () => {
    const subjects = await getAll('subjects');
    const topic = await addRecord('topics', {
      subjectId: subjects[0].id,
      name: 'Deadlocks',
      order: 0,
    });
    const concept = await addRecord('concepts', {
      subjectId: subjects[0].id,
      topicId: topic.id,
      name: 'Deadlocks',
    });
    await addRecord('questions', {
      subjectId: subjects[0].id,
      topicId: topic.id,
      type: 'MCQ',
    });
    await addRecord('notes', {
      conceptId: concept.id,
      topicId: topic.id,
      title: 'Banker algorithm',
    });

    await deleteTopicTransactional(topic.id);
    expect((await getAll('topics')).length).toBe(0);
    expect((await getAll('questions'))[0].topicId).toBeNull();
    expect((await getAll('notes'))[0].topicId).toBeNull();
    expect((await getAll('concepts'))[0].topicId).toBeNull();
  });

  it('exports and restores a backup including screenshot attachments', async () => {
    const subjects = await getAll('subjects');
    const q = await addRecord('questions', {
      subjectId: subjects[0].id,
      topicId: null,
      type: 'NAT',
      correctAnswer: '42',
    });
    await saveQuestionScreenshots(q.id, [
      new File([new Uint8Array([9, 8, 7, 6])], 'pic.png', { type: 'image/png' }),
    ]);

    const backup = await exportBackup();
    await deleteQuestionTransactional(q.id);
    expect((await getAll('questions')).length).toBe(0);
    expect((await getAll('assets')).length).toBe(0);

    await restoreBackup(backup);
    expect((await getAll('questions')).length).toBe(1);
    const restoredAssets = await getAll('assets');
    expect(restoredAssets.length).toBe(1);
    expect(restoredAssets[0].size).toBe(4);
  });

  it('does not duplicate seeded subjects on concurrent openDatabase calls', async () => {
    closeDatabase();
    const dbName = `gate-os-concurrent-${crypto.randomUUID()}`;
    await Promise.all([openDatabase(dbName), openDatabase(dbName)]);
    const subjects = await getAll('subjects');
    expect(subjects.length).toBe(12);
    expect(new Set(subjects.map((s) => s.name)).size).toBe(12);
  });

  it('auto-deduplicates pre-existing duplicate subjects and remaps linked records', async () => {
    const subjects = await getAll('subjects');
    const first = subjects[0];
    const dup = await addRecord('subjects', {
      name: first.name,
      color: first.color,
      order: first.order,
    });
    const topic = await addRecord('topics', {
      subjectId: dup.id,
      name: 'Remapped topic',
      order: 0,
    });
    const q = await addRecord('questions', {
      subjectId: dup.id,
      topicId: topic.id,
      type: 'MCQ',
    });

    const dbName = (await openDatabase()).name;
    closeDatabase();
    await openDatabase(dbName);

    const cleanedSubjects = await getAll('subjects');
    expect(cleanedSubjects.length).toBe(12);
    expect((await getAll('topics')).find((t) => t.id === topic.id)?.subjectId).toBe(first.id);
    expect((await getAll('questions')).find((item) => item.id === q.id)?.subjectId).toBe(first.id);
  });
});
