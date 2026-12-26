// One backup file for everything: the study log and the first app's records.
// Restoring only adds. If a record is in both places, the newer one stays.

import { mergeLogs, type LogEntry } from '../domain/log';
import { exportBackup, readBackup } from '../old/data/backup';
import { mergeData } from '../old/data/db';
import type { BackupPayload } from '../old/types/models';
import { addToLog, readLog } from './studyDb';

export interface FullBackup extends Omit<BackupPayload, 'version'> {
  version: 3;
  studyLog: LogEntry[];
}

export async function makeBackup(db: IDBDatabase): Promise<FullBackup> {
  const old = await exportBackup();
  return { ...old, version: 3, studyLog: await readLog(db) };
}

const KINDS = ['opened', 'notLearned', 'answer', 'cause', 'doubt', 'mark', 'unmark', 'remembered', 'notYet'];
const RANGE_KINDS = ['mark', 'unmark'], TEXT_KINDS = [...RANGE_KINDS, 'remembered', 'notYet', 'doubt'];

export function checkLog(raw: unknown): LogEntry[] {
  if (!Array.isArray(raw)) throw new Error('The study log in this backup is damaged. Nothing was restored.');
  for (const e of raw) {
    const good = e && ['id', 'at', 'topic', 'step', 'attempt'].every((k) => typeof e[k] === 'string') && /^\d{4}-\d\d-\d\dT/.test(e.at) && KINDS.includes(e.kind)
      && (!TEXT_KINDS.includes(e.kind) || typeof e.text === 'string')
      && (!RANGE_KINDS.includes(e.kind) || (Number.isInteger(e.from) && Number.isInteger(e.to)));
    if (!good) throw new Error('An entry in this backup is damaged. Nothing was restored.');
  }
  return raw as LogEntry[];
}

// Accepts the new backups and the two kinds that the first app made. Everything is checked before anything is saved.
export async function restoreFullBackup(db: IDBDatabase, raw: unknown): Promise<{ added: number }> {
  const file = raw as Partial<FullBackup> | null;
  const isNew = file?.version === 3;
  const log = isNew ? checkLog(file.studyLog) : [];
  const old = readBackup(isNew ? { ...file, version: 2, studyLog: undefined } : raw);

  const before = await readLog(db);
  const added = mergeLogs(before, log).length - before.length;
  await addToLog(db, log);
  await mergeData(old);
  return { added };
}
