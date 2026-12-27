// Your own versions of the pictures in the notes, kept on your devices only. The public website has clean copies.
// They come from one file that you add on the Backup page: { "arrays": { "mem": "data:image/webp;base64,…" } }.
// They have a database of their own, so that nothing here can touch your answers.

export type Pictures = Record<string, string>;
// `fresh` means added on this device and not yet sent to the private repository.
interface Kept { topic: string; pictures: Pictures; fresh: boolean }

// Your own solutions of past questions are kept the same way, one record per question: solution-422834.
export const SOLUTION = 'solution-';

const inUse = new Map<string, Pictures>();
let loading: Promise<void> | null = null;

const finish = <T>(r: IDBRequest<T>) => new Promise<T>((done, fail) => { r.onsuccess = () => done(r.result); r.onerror = () => fail(r.error); });

async function store<T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const opening = indexedDB.open('gate-os-pictures', 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore('topics', { keyPath: 'topic' });
  const db = await finish(opening);
  try {
    const t = db.transaction('topics', mode), saved = new Promise<void>((done, fail) => { t.oncomplete = () => done(); t.onabort = () => fail(t.error); });
    const result = await finish(job(t.objectStore('topics')));
    await saved;
    return result;
  } finally { db.close(); }
}

export const ownPicture = (topic: string, name: string): string | undefined => inUse.get(topic)?.[name];
export const countOwn = () => [...inUse].filter(([topic]) => !topic.startsWith(SOLUTION)).map(([topic, p]) => ({ topic, count: Object.keys(p).length }));

export const readKept = () => store<Kept[]>('readonly', (s) => s.getAll());
export async function keep(topic: string, pictures: Pictures, fresh: boolean) {
  await store('readwrite', (s) => s.put({ topic, pictures, fresh } satisfies Kept));
  inUse.set(topic, pictures);
}

// Read them once, before the first note is shown. Without them the note still opens, with the clean copies.
export const loadOwnPictures = () => (loading ??= readKept().then((all) => all.forEach((k) => inUse.set(k.topic, k.pictures))).catch(() => undefined));

export const solutionsOf = (number: string): Pictures => inUse.get(SOLUTION + number) ?? {};
export const keepSolutions = (number: string, pictures: Pictures) => keep(SOLUTION + number, pictures, true);
export async function allSolutions(): Promise<Record<string, Pictures>> {
  const all = await readKept().catch(() => []);
  return Object.fromEntries(all.filter((k) => k.topic.startsWith(SOLUTION) && Object.keys(k.pictures).length).map((k) => [k.topic.slice(SOLUTION.length), k.pictures]));
}

// Only pictures get through, because the file could be anything.
export function checkPictures(content: unknown, mayBeEmpty = false): Pictures {
  const entries = content && typeof content === 'object' && !Array.isArray(content) ? Object.entries(content) : [];
  if ((!entries.length && !mayBeEmpty) || !entries.every(([, v]) => typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(v))) throw new Error('This is not a file with GateOS pictures. Nothing was changed.');
  return Object.fromEntries(entries) as Pictures;
}

export async function addPictureFile(text: string): Promise<number> {
  let content: unknown;
  try { content = JSON.parse(text); } catch { content = null; }
  const topics = content && typeof content === 'object' ? Object.entries(content).map(([topic, p]) => [topic, checkPictures(p)] as const) : [];
  if (!topics.length || !topics.every(([topic]) => /^[a-z0-9-]+$/.test(topic))) throw new Error('This is not a file with GateOS pictures. Nothing was changed.');
  for (const [topic, pictures] of topics) await keep(topic, pictures, true);
  return topics.reduce((n, [, p]) => n + Object.keys(p).length, 0);
}
