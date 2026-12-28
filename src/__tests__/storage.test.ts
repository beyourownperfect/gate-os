import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { LogEntry } from '../domain/log';
import { addToLog, openStudyDb, readLog } from '../data/studyDb';
import { makeBackup, restoreFullBackup } from '../data/backup';
import { addRecord, closeDatabase, getAll, openDatabase, saveQuestionScreenshots } from '../old/data/db';
import { exportBackup } from '../old/data/backup';

const entry = (id: string, right = true): LogEntry => ({
  id, at: `2027-01-01T00:00:0${id.length}Z`, topic: 'arrays', step: 's', attempt: id, kind: 'answer',
  answer: 5, right, sure: true, helped: false, seen: false, seconds: 9, mode: 'session',
});

let db: IDBDatabase;
beforeEach(async () => {
  db = await openStudyDb(`study-${crypto.randomUUID()}`);
  await openDatabase(`old-${crypto.randomUUID()}`);
});
afterEach(() => { db.close(); closeDatabase(); });

describe('the study log', () => {
  it('saves a double click once, and never overwrites the first answer', async () => {
    await Promise.all([addToLog(db, [entry('a', true)]), addToLog(db, [entry('a', false)])]);
    const log = await readLog(db);
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ right: true });
  });

  it('saves all entries or none', async () => {
    const broken = { ...entry('bb'), answer: (() => 0) as unknown as number }; // a function cannot be stored
    await expect(addToLog(db, [entry('a'), broken])).rejects.toThrow();
    expect(await readLog(db)).toHaveLength(0);
  });
});

describe('one backup for everything', () => {
  it('brings back answers, old questions and their pictures in an empty browser', async () => {
    await addToLog(db, [entry('a')]);
    const q = await addRecord('questions', { subjectId: 's', topicId: null, type: 'MCQ' });
    await saveQuestionScreenshots(q.id, [new File([new Uint8Array([1, 2, 3])], 'p.png', { type: 'image/png' })]);
    const file = JSON.parse(JSON.stringify(await makeBackup(db)));

    closeDatabase();
    await openDatabase(`empty-${crypto.randomUUID()}`);
    const empty = await openStudyDb(`empty-${crypto.randomUUID()}`);
    expect(await restoreFullBackup(empty, file)).toEqual({ added: 1 });
    expect(await readLog(empty)).toEqual([entry('a')]);
    expect((await getAll('questions')).map((x) => x.id)).toEqual([q.id]);
    expect((await getAll('assets'))[0].size).toBe(3);
    empty.close();
  });

  it('only adds: what was saved after the backup stays', async () => {
    await addToLog(db, [entry('a')]);
    const file = JSON.parse(JSON.stringify(await makeBackup(db)));
    await addToLog(db, [entry('bb')]);
    const later = await addRecord('questions', { subjectId: 's', topicId: null, type: 'NAT' });
    expect(await restoreFullBackup(db, file)).toEqual({ added: 0 });
    expect(await readLog(db)).toHaveLength(2);
    expect((await getAll('questions')).map((x) => x.id)).toContain(later.id);
  });

  it('keeps the newer copy of an old record', async () => {
    const q = await addRecord('questions', { subjectId: 's', topicId: null, type: 'MCQ', correctAnswer: 'A' });
    const file = JSON.parse(JSON.stringify(await exportBackup()));
    file.records.questions[0].correctAnswer = 'B';
    file.records.questions[0].updatedAt = '2020-01-01T00:00:00Z';
    await restoreFullBackup(db, file); // a backup of the first app
    expect((await getAll('questions')).find((x) => x.id === q.id)?.correctAnswer).toBe('A');
  });

  it('changes nothing if the file is damaged', async () => {
    const file = JSON.parse(JSON.stringify(await makeBackup(db)));
    await expect(restoreFullBackup(db, { ...file, studyLog: [entry('a'), { id: 'x' }] })).rejects.toThrow(/damaged/);
    await expect(restoreFullBackup(db, { hello: 1 })).rejects.toThrow();
    expect(await readLog(db)).toHaveLength(0);
  });
});
