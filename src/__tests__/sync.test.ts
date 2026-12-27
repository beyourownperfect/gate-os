import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LogEntry } from '../domain/log';
import { connect, sync, syncPictures, type Connection } from '../data/sync';
import { addPictureFile, keep, ownPicture, readKept } from '../data/ownPictures';
import { addToLog, openStudyDb, readLog } from '../data/studyDb';

const entry = (id: string, day = '2027-01-01'): LogEntry => ({ id, at: `${day}T10:00:00.000Z`, topic: 'arrays', step: 's', attempt: id, kind: 'doubt', text: `ধন্যবাদ → ${id}` });

// A small GitHub: files with a sha, and a write is refused if the sha is not the current one.
let files: Map<string, { sha: string; content: string }>, isPrivate: boolean, online: boolean, calls: string[], beforeWrite: (() => void) | null, n: number;
const answer = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
function github(url: string, options: RequestInit = {}): Response {
  if (!online) throw new TypeError('Failed to fetch');
  const path = url.replace('https://api.github.com', ''), name = path.split(/\/contents\/(?:log|pictures)\//)[1];
  calls.push(`${options.method ?? 'GET'} ${path}`);
  if ((options.headers as Record<string, string>).Authorization !== 'Bearer good') return answer(401);
  if (path === '/user') return answer(200, { login: 'me' });
  if (path === '/repos/me/gate-os-progress') return answer(200, { full_name: 'me/gate-os-progress', private: isPrivate });
  if (path.endsWith('/contents/log')) return files.size ? answer(200, [...files].map(([k, f]) => ({ name: k, sha: f.sha }))) : answer(404);
  if (path.endsWith('/contents/pictures')) return files.size ? answer(200, [...files].map(([k, f]) => ({ name: k, sha: f.sha }))) : answer(404);
  if (options.method === 'PUT') {
    beforeWrite?.();
    const body = JSON.parse(options.body as string) as { content: string; sha?: string };
    if (files.get(name)?.sha !== body.sha) return answer(body.sha ? 409 : 422);
    files.set(name, { sha: `sha${++n}`, content: body.content });
    return answer(200, { content: { sha: `sha${n}` } });
  }
  const file = files.get(name);
  if (file && (options.headers as Record<string, string>).Accept.includes('raw')) return new Response(atob(file.content));
  return file ? answer(200, { ...file, encoding: 'base64' }) : answer(404);
}

let laptop: IDBDatabase, phone: IDBDatabase, onLaptop: Connection, onPhone: Connection;
beforeEach(async () => {
  files = new Map(); isPrivate = true; online = true; calls = []; beforeWrite = null; n = 0;
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => github(url, options));
  vi.stubGlobal('localStorage', { setItem: () => undefined, getItem: () => null, removeItem: () => undefined });
  [laptop, phone] = await Promise.all([openStudyDb(`l-${crypto.randomUUID()}`), openStudyDb(`p-${crypto.randomUUID()}`)]);
  [onLaptop, onPhone] = [await connect('good'), await connect('good')];
});
afterEach(() => { laptop.close(); phone.close(); vi.unstubAllGlobals(); });
const ids = async (db: IDBDatabase) => (await readLog(db)).map((e) => e.id).sort().join();

describe('syncing two devices', () => {
  it('gives both devices everything, in any language', async () => {
    await addToLog(laptop, [entry('a'), entry('b', '2027-01-02')]);
    await addToLog(phone, [entry('c')]);
    await sync(laptop, onLaptop);
    expect(await sync(phone, onPhone)).toBe(2);
    expect(await sync(laptop, onLaptop)).toBe(1);
    expect(await ids(laptop)).toBe('a,b,c');
    expect(await readLog(phone)).toEqual(await readLog(laptop));
  });

  it('loses nothing when both save at the same moment', async () => {
    await addToLog(laptop, [entry('a')]);
    await addToLog(phone, [entry('b')]);
    beforeWrite = () => { beforeWrite = null; files.set('2027-01-01.json', { sha: 'other', content: btoa(JSON.stringify([{ ...entry('z'), text: 'z' }])) }); };
    await sync(laptop, onLaptop);
    await sync(phone, onPhone);
    await sync(laptop, onLaptop);
    expect(await ids(laptop)).toBe('a,b,z');
    expect(await ids(phone)).toBe('a,b,z');
  });

  it('keeps offline answers here and sends them later, even from an old day', async () => {
    await addToLog(phone, [entry('a')]);
    await sync(phone, onPhone);
    online = false;
    await addToLog(phone, [entry('b')]);
    await expect(sync(phone, onPhone)).rejects.toThrow('safe on this device');
    online = true;
    await sync(phone, onPhone);
    expect(await sync(laptop, onLaptop)).toBe(2);
  });

  it('asks only one question when nothing changed', async () => {
    await addToLog(laptop, [entry('a'), entry('b', '2027-01-02')]);
    await sync(laptop, onLaptop);
    calls = [];
    await sync(laptop, onLaptop);
    expect(calls).toEqual(['GET /repos/me/gate-os-progress/contents/log']);
  });

  it('saves nothing from a damaged file, and does not overwrite it', async () => {
    await addToLog(laptop, [entry('a')]);
    files.set('2027-01-01.json', { sha: 'bad', content: btoa('[{"id":"x"}]') });
    await expect(sync(laptop, onLaptop)).rejects.toThrow('damaged');
    expect(await ids(laptop)).toBe('a');
    expect(files.get('2027-01-01.json')?.sha).toBe('bad');
  });

  it('refuses a public repository and a wrong key', async () => {
    await expect(connect('bad')).rejects.toThrow('no longer accepts');
    isPrivate = false;
    await expect(connect('good')).rejects.toThrow('is public');
  });
});

describe('your original pictures', () => {
  const picture = (letters: string) => `data:image/webp;base64,${letters}`;
  const change = () => { indexedDB = new IDBFactory(); }; // the other device: it has no pictures of its own

  it('reach the other device, and a newer file replaces them there', async () => {
    const one = indexedDB;
    await addPictureFile(JSON.stringify({ arrays: { mem: picture('AAAA') } }));
    expect(await syncPictures(onLaptop)).toBe(false);
    change();
    expect(await syncPictures(onPhone)).toBe(true);
    expect((await readKept())[0].pictures.mem).toBe(picture('AAAA'));
    calls = [];
    expect(await syncPictures(onPhone)).toBe(false);
    expect(calls).toHaveLength(1);
    const two = indexedDB;
    indexedDB = one;
    await addPictureFile(JSON.stringify({ arrays: { mem: picture('BBBB') } }));
    await syncPictures(onLaptop);
    indexedDB = two;
    expect(await syncPictures(onPhone)).toBe(true);
    expect(ownPicture('arrays', 'mem')).toBe(picture('BBBB'));
  });

  it('refuses a file that holds anything else', async () => {
    change();
    for (const bad of ['no', '{}', '[]', '{"arrays":{}}', '{"arrays":{"mem":"https://example.com/a.png"}}', '{"arrays":{"mem":"data:image/svg+xml;base64,AAAA"}}', '{"../x":{"mem":"data:image/png;base64,AAAA"}}'])
      await expect(addPictureFile(bad)).rejects.toThrow('Nothing was changed');
    expect(await readKept()).toEqual([]);
  });

  it('puts your own solutions from two devices together, and takes over a removal', async () => {
    const mine = 'solution-422834';
    await keep(mine, { a: picture('AAAA') }, true);
    await syncPictures(onLaptop);
    change();
    await keep(mine, { b: picture('BBBB') }, true);
    await syncPictures(onPhone);
    expect(Object.keys((await readKept())[0].pictures).sort()).toEqual(['a', 'b']);
    await keep(mine, {}, true);
    await syncPictures(onPhone);
    change();
    await syncPictures(onLaptop);
    expect((await readKept())[0].pictures).toEqual({});
  });
});
