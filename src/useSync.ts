// When to sync: on opening, on coming back to the app, on coming online, and shortly after you answer something.
import { useCallback, useEffect, useRef, useState } from 'react';
import { connect, readConnection, saveConnection, sync, syncPictures } from './data/sync';

const WAIT = 15_000; // after an answer, so that several answers go together

export interface Sync {
  repo: string | null; // null: not connected
  busy: boolean;
  lastAt: Date | null;
  problem: string;
  join: (key: string) => Promise<void>;
  leave: () => void;
  now: () => void;
}

export function useSync(db: IDBDatabase | null, entries: number, reload: () => Promise<void>): Sync {
  const [repo, setRepo] = useState(() => readConnection()?.repo ?? null);
  const [busy, setBusy] = useState(false), [lastAt, setLastAt] = useState<Date | null>(null), [problem, setProblem] = useState('');
  const running = useRef(false), again = useRef(false);

  const now = useCallback(async () => {
    if (!db || !readConnection()) return;
    if (running.current) { again.current = true; return; }
    running.current = true;
    setBusy(true);
    try {
      do {
        again.current = false;
        const c = readConnection();
        if (!c) break;
        if (await sync(db, c)) await reload();
        if (await syncPictures(c)) await reload();
      } while (again.current);
      setLastAt(new Date());
      setProblem('');
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'The sync did not work.');
    }
    running.current = false;
    setBusy(false);
  }, [db, reload]);

  useEffect(() => {
    const go = () => void now();
    // Leaving the app is the moment to send what is waiting, because you may pick up the other device next.
    const events: Array<[EventTarget, string]> = [[window, 'focus'], [window, 'online'], [document, 'visibilitychange']];
    go();
    for (const [target, name] of events) target.addEventListener(name, go);
    return () => { for (const [target, name] of events) target.removeEventListener(name, go); };
  }, [now, repo]);

  useEffect(() => {
    const timer = setTimeout(() => void now(), WAIT);
    return () => clearTimeout(timer);
  }, [entries, now]);

  const join = async (key: string) => {
    setBusy(true);
    try {
      const c = await connect(key.trim());
      saveConnection(c);
      setProblem('');
      setRepo(c.repo);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'That did not work.');
    }
    setBusy(false);
  };
  const leave = () => { saveConnection(null); setRepo(null); setLastAt(null); setProblem(''); };
  return { repo, busy, lastAt, problem, join, leave, now: () => void now() };
}
