// The study log, held in memory for the screens and saved in the browser.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { mergeLogs, type LogEntry } from './domain/log';
import type { TopicEntry } from './domain/topic';
import { addToLog, openStudyDb, readLog } from './data/studyDb';
import { loadTopicList } from './data/topics';
import { useSync, type Sync } from './useSync';

// An entry without the parts that are filled in when it is saved.
type Draft<E> = E extends LogEntry ? Omit<E, 'id' | 'at'> & { id?: string } : never;
export type NewEntry = Draft<LogEntry>;

export interface Study {
  topics: TopicEntry[];
  log: LogEntry[];
  db: IDBDatabase | null;
  record: (entry: NewEntry) => Promise<boolean>; // false: it could not be saved
  reload: () => Promise<void>;
  sync: Sync;
}

const StudyContext = createContext<Study | null>(null);
export const StudyProvider = StudyContext.Provider;
export function useStudy(): Study {
  const study = useContext(StudyContext);
  if (!study) throw new Error('useStudy needs a StudyProvider around it.');
  return study;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function useStudyData() {
  const [topics, setTopics] = useState<TopicEntry[] | null>(null);
  const [log, setLog] = useState<LogEntry[] | null>(null);
  const [error, setError] = useState('');
  const db = useRef<IDBDatabase | null>(null);

  const reload = useCallback(async () => {
    try {
      db.current ??= await openStudyDb();
      const saved = await readLog(db.current);
      setLog((shown) => mergeLogs(shown ?? [], saved));
    } catch (e) {
      db.current = null;
      setLog((shown) => shown ?? []);
      setError(`Your answers cannot be saved right now. ${message(e)} Reload the page before you study.`);
    }
  }, []);

  useEffect(() => {
    loadTopicList().then(setTopics).catch(() => { setTopics([]); setError('The topics did not load. Check your connection and reload the page.'); });
    void reload();
    // Answers given in another tab show up when you come back to this one.
    const back = () => void reload();
    window.addEventListener('focus', back);
    return () => window.removeEventListener('focus', back);
  }, [reload]);

  const record = useCallback(async (entry: NewEntry): Promise<boolean> => {
    const full = { ...entry, id: entry.id ?? crypto.randomUUID(), at: new Date().toISOString() } as LogEntry;
    try {
      db.current ??= await openStudyDb();
      await addToLog(db.current, [full]);
      setLog((shown) => mergeLogs(shown ?? [], [full]));
      if (full.kind === 'answer') void navigator.storage?.persist?.();
      return true;
    } catch (e) {
      db.current = null;
      setError(`This was not saved. ${message(e)} Try the button again.`);
      return false;
    }
  }, []);

  const sync = useSync(db.current, log?.length ?? 0, reload);
  const study: Study | null = topics && log ? { topics, log, db: db.current, record, reload, sync } : null;
  return { study, error, clearError: () => setError('') };
}
