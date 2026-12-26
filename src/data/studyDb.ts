// Keeps the study log in this browser (IndexedDB).
// It has its own database. The first app's database, gate-os-react-db, is never changed by the study pages,
// so the first app keeps working and nothing in it can be lost by an update here.

import { sortLog, type LogEntry } from '../domain/log';

export const STUDY_DB = 'gate-os-study-db';
const STORE = 'log';

export function openStudyDb(name = STUDY_DB): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onerror = () => reject(req.error ?? new Error('Your browser did not open the study log.'));
    req.onsuccess = () => {
      // If a newer version of the app opens in another tab, let it through.
      req.result.onversionchange = () => req.result.close();
      resolve(req.result);
    };
  });
}

function finished(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Your browser did not save this.'));
  });
}

export async function readLog(db: IDBDatabase): Promise<LogEntry[]> {
  const tx = db.transaction(STORE);
  const req = tx.objectStore(STORE).getAll();
  await finished(tx);
  return sortLog(req.result as LogEntry[]);
}

// Add entries in one transaction: all of them are saved, or none.
// An id that is already there is skipped, so a double click cannot save an answer twice.
export async function addToLog(db: IDBDatabase, entries: LogEntry[]): Promise<void> {
  const tx = db.transaction(STORE, 'readwrite');
  const store = tx.objectStore(STORE);
  for (const entry of entries) {
    const known = store.getKey(entry.id);
    known.onsuccess = () => {
      if (known.result === undefined) store.add(entry);
    };
  }
  await finished(tx);
}
