// Keeps the study log the same on your phone and laptop, through a private repository in your own GitHub account.
// The repository holds one file per day: log/2026-12-26.json. The log is only added to, so two devices never disagree:
// syncing a day means that both sides end up with every entry that either of them had. Nothing is ever removed.
// Your original pictures go along, one file per topic: pictures/arrays.json.
import { mergeLogs, type LogEntry } from '../domain/log';
import { checkLog } from './backup';
import { checkPictures, keep, readKept, SOLUTION, type Pictures } from './ownPictures';
import { addToLog, readLog } from './studyDb';

export const SYNC_REPO = 'gate-os-progress';
const API = 'https://api.github.com';
const KEY = 'gateos-sync';
const TRIES = 4;

// `days` remembers what a day looked like after its last sync, so that an unchanged day is not downloaded again.
export interface Connection { key: string; repo: string; days: Record<string, { sha: string; entries: number }>; pictures?: Record<string, string> }

export function readConnection(): Connection | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Connection | null; } catch { return null; }
}
export function saveConnection(c: Connection | null) {
  if (c) localStorage.setItem(KEY, JSON.stringify(c));
  else localStorage.removeItem(KEY);
}

async function ask(key: string, path: string, options: RequestInit = {}, accept = 'application/vnd.github+json'): Promise<Response> {
  let response: Response;
  try {
    // no-store: otherwise the browser may answer with a list that is a minute old.
    response = await fetch(API + path, { ...options, cache: 'no-store', headers: { Authorization: `Bearer ${key}`, Accept: accept } });
  } catch {
    throw new Error('GitHub could not be reached. Your answers are safe on this device and will sync later.');
  }
  if (response.status === 401) throw new Error('GitHub no longer accepts this key. It may have expired. Make a new one and connect again.');
  if (response.status === 403 || response.status === 429) throw new Error('GitHub refused. The key needs "Contents: Read and write" for this repository. If it has that, try again in an hour.');
  return response;
}

const failed = (r: Response) => new Error(`GitHub answered with an error (${r.status}). Your answers are safe on this device.`);

// Check the key and the repository before anything is sent. A public repository is refused.
export async function connect(key: string): Promise<Connection> {
  const user = await ask(key, '/user');
  if (!user.ok) throw failed(user);
  const { login } = (await user.json()) as { login: string };
  const found = await ask(key, `/repos/${login}/${SYNC_REPO}`);
  if (found.status === 404) throw new Error(`This key can't see a repository called ${SYNC_REPO}. Make the repository first, then choose it when you make the key.`);
  if (!found.ok) throw failed(found);
  const repo = (await found.json()) as { full_name: string; private: boolean };
  if (!repo.private) throw new Error(`${repo.full_name} is public. Make it private first, so that only you can see your progress.`);
  return { key, repo: repo.full_name, days: {} };
}

// GitHub sends and takes files as base64. This keeps every letter of every language intact.
const toBase64 = (text: string) => {
  let bytes = '';
  for (const b of new TextEncoder().encode(text)) bytes += String.fromCharCode(b);
  return btoa(bytes);
};
const fromBase64 = (text: string) => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

interface RemoteDay { sha: string | undefined; entries: LogEntry[] }

async function readDay(c: Connection, day: string): Promise<RemoteDay> {
  const r = await ask(c.key, `/repos/${c.repo}/contents/log/${day}.json`);
  if (r.status === 404) return { sha: undefined, entries: [] };
  if (!r.ok) throw failed(r);
  const file = (await r.json()) as { sha: string; content: string; encoding: string };
  // GitHub leaves out the content of a file over 1 MB. Treating that as empty would lose entries, so stop.
  if (file.encoding !== 'base64') throw new Error(`The file for ${day} is too large to sync.`);
  return { sha: file.sha, entries: checkLog(JSON.parse(fromBase64(file.content))) };
}

// The new sha, or null if the other device saved this day at the same moment.
async function writeDay(c: Connection, day: string, entries: LogEntry[], sha: string | undefined): Promise<string | null> {
  const content = toBase64(`[\n${entries.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`);
  const r = await ask(c.key, `/repos/${c.repo}/contents/log/${day}.json`, { method: 'PUT', body: JSON.stringify({ message: `Study log, ${day}`, content, sha }) });
  if (r.status === 409 || r.status === 422) return null;
  if (!r.ok) throw failed(r);
  return ((await r.json()) as { content: { sha: string } }).content.sha;
}

const byDay = (log: LogEntry[]) => {
  const days = new Map<string, LogEntry[]>();
  for (const e of log) days.set(e.at.slice(0, 10), [...(days.get(e.at.slice(0, 10)) ?? []), e]);
  return days;
};

async function syncDay(db: IDBDatabase, c: Connection, day: string, mine: LogEntry[]): Promise<number> {
  for (let i = 0; i < TRIES; i++) {
    const theirs = await readDay(c, day), both = mergeLogs(mine, theirs.entries);
    // Save here first. If the upload fails after this, the next sync picks it up.
    if (both.length > mine.length) await addToLog(db, theirs.entries);
    const sha = both.length > theirs.entries.length ? await writeDay(c, day, both, theirs.sha) : theirs.sha;
    if (sha) {
      c.days[day] = { sha, entries: both.length };
      saveConnection(c);
      return both.length - mine.length;
    }
  }
  throw new Error('Your other device is saving at the same moment. The next sync will finish this.');
}

// Returns how many entries came from the other device.
export async function sync(db: IDBDatabase, c: Connection): Promise<number> {
  const r = await ask(c.key, `/repos/${c.repo}/contents/log`);
  let files: Array<{ name: string; sha: string }> = [];
  if (r.ok) files = (await r.json()) as typeof files;
  // A new repository has no log folder yet. A repository that is gone answers the same, and connect() tells them apart.
  else if (r.status === 404) await connect(c.key);
  else throw failed(r);

  const mine = byDay(await readLog(db)), remote = new Map<string, string>();
  for (const f of files) if (/^\d{4}-\d\d-\d\d\.json$/.test(f.name)) remote.set(f.name.slice(0, 10), f.sha);
  let added = 0;
  for (const day of [...new Set([...mine.keys(), ...remote.keys()])].sort()) {
    const entries = mine.get(day) ?? [], known = c.days[day];
    if (known && known.sha === remote.get(day) && known.entries === entries.length) continue;
    added += await syncDay(db, c, day, entries);
  }
  return added;
}

// Pictures from your notes are not merged. A file that you just added on this device wins, otherwise the one in the repository does.
// Your own solutions are merged when both devices added one to the same question.
// GitHub keeps every earlier version. Returns whether this device got new pictures.
export async function syncPictures(c: Connection): Promise<boolean> {
  const folder = `/repos/${c.repo}/contents/pictures`, list = await ask(c.key, folder);
  if (!list.ok && list.status !== 404) throw failed(list);
  const files = list.ok ? ((await list.json()) as Array<{ name: string; sha: string }>) : [];
  const remote = new Map(files.filter((f) => /^[a-z0-9-]+\.json$/.test(f.name)).map((f) => [f.name.slice(0, -5), f.sha]));
  const seen = { ...c.pictures };
  const done = (topic: string, sha: string) => { seen[topic] = sha; c.pictures = seen; saveConnection(c); };
  // "raw", because the usual answer leaves out the content of a file over 1 MB.
  const read = async (topic: string): Promise<Pictures> => {
    const r = await ask(c.key, `${folder}/${topic}.json`, {}, 'application/vnd.github.raw+json');
    if (!r.ok) throw failed(r);
    return checkPictures(await r.json(), topic.startsWith(SOLUTION));
  };
  let changed = false;
  const mine = new Map((await readKept()).map((k) => [k.topic, k]));
  for (const [topic, k] of mine) {
    if (!k.fresh && remote.has(topic)) continue;
    let pictures = k.pictures;
    if (topic.startsWith(SOLUTION) && remote.has(topic) && seen[topic] !== remote.get(topic)) {
      pictures = { ...(await read(topic)), ...pictures };
      changed = true;
    }
    const r = await ask(c.key, `${folder}/${topic}.json`, { method: 'PUT', body: JSON.stringify({ message: `Pictures for ${topic}`, content: toBase64(JSON.stringify(pictures)), sha: remote.get(topic) }) });
    if (!r.ok) throw failed(r); // still fresh, so the next sync tries again
    done(topic, ((await r.json()) as { content: { sha: string } }).content.sha);
    // Something added during the upload stays, and goes with the next sync.
    const now = (await readKept()).find((x) => x.topic === topic)!, same = JSON.stringify(now.pictures) === JSON.stringify(k.pictures);
    await keep(topic, same ? pictures : { ...pictures, ...now.pictures }, !same);
    remote.delete(topic);
  }
  for (const [topic, sha] of remote) {
    if (mine.has(topic) && seen[topic] === sha) continue;
    await keep(topic, await read(topic), false);
    done(topic, sha);
    changed = true;
  }
  return changed;
}
