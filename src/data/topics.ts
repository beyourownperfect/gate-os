// Reads the topic files that are published with the app.
import type { Topic, TopicEntry } from '../domain/topic';
import type { Coverage } from '../domain/coverage';

async function readJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} did not load.`);
  return res.json() as Promise<T>;
}

// Each file is loaded once per visit. A failed load is forgotten, so that it can be tried again.
const loaded = new Map<string, Promise<unknown>>();
function once<T>(path: string): Promise<T> {
  let file = loaded.get(path) as Promise<T> | undefined;
  if (!file) {
    file = readJson<T>(path);
    loaded.set(path, file);
    file.catch(() => loaded.delete(path));
  }
  return file;
}

export const loadTopicList = () => once<TopicEntry[]>('topics/index.json');
export const loadTopic = (id: string) => once<Topic>(`topics/${id}/topic.json`);
export const loadCoverage = () => once<Coverage>('coverage.json');
export const pictureUrl = (topic: string, name: string) => `topics/${topic}/img/${name}.png`;

function pictureNames(t: Topic): string[] {
  const names = t.steps.flatMap((s) => (s.k === 'say' ? s.img : s.k === 'num' ? [s.img, s.wimg] : s.img ? [s.img] : []));
  return [...new Set([...names, ...(t.matters?.archive ?? []).flatMap((a) => a.img)])];
}

// Fetch every picture of a topic once, so that the topic also works without internet. See public/sw.js.
export function keepForOffline(id: string, topic: Topic): void {
  if (!('serviceWorker' in navigator)) return;
  void navigator.serviceWorker.ready.then(async () => {
    for (const name of pictureNames(topic)) await fetch(pictureUrl(id, name)).catch(() => undefined);
  }).catch(() => undefined);
}
