import type { AppData, Asset, BaseRecord, Settings, StoreName } from '../types/models';
import { DEFAULT_EXAM_DATE } from '../types/models';
import { DEFAULT_SUBJECT_NAMES } from '../domain/subjects';

export const DB_NAME = 'gate-os-react-db';
export const DB_VERSION = 1;

export const STORE_NAMES: StoreName[] = [
  'subjects',
  'topics',
  'concepts',
  'questions',
  'attempts',
  'notes',
  'noteRevisions',
  'assets',
  'events',
  'settings',
  'cards',
  'mistakes',
];

let dbInstance: IDBDatabase | null = null;
let openPromise: Promise<IDBDatabase> | null = null;

export function createId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

function reqPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export function closeDatabase(): void {
  openPromise = null;
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export async function openDatabase(name = DB_NAME): Promise<IDBDatabase> {
  if (dbInstance && dbInstance.name === name) return dbInstance;
  if (openPromise) return openPromise;

  openPromise = (async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(name, DB_VERSION);
      req.onupgradeneeded = () => {
        const database = req.result;
        const upgradeTx = req.transaction!;
        for (const storeName of STORE_NAMES) {
          const store = database.objectStoreNames.contains(storeName)
            ? upgradeTx.objectStore(storeName)
            : database.createObjectStore(storeName, { keyPath: 'id' });

          const indexMap: Record<string, Array<[string, string]>> = {
            questions: [
              ['subjectId', 'subjectId'],
              ['topicId', 'topicId'],
              ['nextReviewAt', 'nextReviewAt'],
            ],
            assets: [
              ['noteId', 'noteId'],
              ['questionId', 'questionId'],
            ],
            attempts: [
              ['questionId', 'questionId'],
              ['createdAt', 'createdAt'],
            ],
            noteRevisions: [
              ['noteId', 'noteId'],
              ['conceptId', 'conceptId'],
              ['topicId', 'topicId'],
            ],
            cards: [
              ['dueAt', 'dueAt'],
              ['topicId', 'topicId'],
            ],
            mistakes: [
              ['questionId', 'questionId'],
              ['dueAt', 'dueAt'],
            ],
          };
          const indexes = indexMap[storeName] ?? [];

          for (const [idxName, keyPath] of indexes) {
            if (!store.indexNames.contains(idxName)) {
              store.createIndex(idxName, keyPath);
            }
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Could not open IndexedDB'));
    });

    await seedDefaults(db);
    dbInstance = db;
    return db;
  })();

  try {
    return await openPromise;
  } catch (err) {
    openPromise = null;
    throw err;
  }
}

async function getDb(): Promise<IDBDatabase> {
  if (!dbInstance) return openDatabase();
  return dbInstance;
}

async function seedDefaults(db: IDBDatabase): Promise<void> {
  // Single readwrite transaction guarantees atomic seeding with no duplicate subjects under StrictMode.
  const subjectTx = db.transaction(['subjects', 'topics', 'concepts', 'questions', 'settings'], 'readwrite');
  const subjectStore = subjectTx.objectStore('subjects');
  const existingSubjects = (await reqPromise(subjectStore.getAll())) as Array<{
    id: string;
    name: string;
    color: string;
    order: number;
    createdAt?: string;
    updatedAt?: string;
  }>;

  if (existingSubjects.length === 0) {
    const colors = ['#0B6F64', '#1D1F3B', '#C7361E'];
    DEFAULT_SUBJECT_NAMES.forEach((name, order) => {
      subjectStore.put({
        id: `default-subject-${order}`,
        name,
        color: colors[order % colors.length],
        order,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      });
    });
  } else {
    // Auto-deduplicate any duplicate subjects created before the StrictMode fix.
    const byName = new Map<string, typeof existingSubjects>();
    for (const s of existingSubjects) {
      const key = s.name.trim().toLowerCase();
      const list = byName.get(key) ?? [];
      list.push(s);
      byName.set(key, list);
    }

    const remap = new Map<string, string>();
    for (const list of byName.values()) {
      if (list.length <= 1) continue;
      list.sort((a, b) => {
        const aDefault = a.id.startsWith('default-subject-') ? 0 : 1;
        const bDefault = b.id.startsWith('default-subject-') ? 0 : 1;
        if (aDefault !== bDefault) return aDefault - bDefault;
        return (a.createdAt ?? '').localeCompare(b.createdAt ?? '');
      });
      const canonical = list[0];
      for (const dup of list.slice(1)) {
        remap.set(dup.id, canonical.id);
        subjectStore.delete(dup.id);
      }
    }

    if (remap.size > 0) {
      for (const storeName of ['topics', 'concepts', 'questions'] as const) {
        const store = subjectTx.objectStore(storeName);
        const rows = (await reqPromise(store.getAll())) as Array<
          BaseRecord & { subjectId?: string }
        >;
        for (const row of rows) {
          if (row.subjectId && remap.has(row.subjectId)) {
            store.put({
              ...row,
              subjectId: remap.get(row.subjectId),
              updatedAt: nowIso(),
            });
          }
        }
      }

      const settingsStore = subjectTx.objectStore('settings');
      const main = (await reqPromise(settingsStore.get('main'))) as Settings | undefined;
      if (main?.lastSubjectId && remap.has(main.lastSubjectId)) {
        settingsStore.put({
          ...main,
          lastSubjectId: remap.get(main.lastSubjectId),
          updatedAt: nowIso(),
        });
      }
    }
  }
  await txDone(subjectTx);

  // Ensure at most one open mistake per question (keeps most recently updated).
  const mistakeTx = db.transaction('mistakes', 'readwrite');
  const mistakeStore = mistakeTx.objectStore('mistakes');
  const allMistakes = (await reqPromise(mistakeStore.getAll())) as Array<
    BaseRecord & { questionId: string; clearedAt: string | null }
  >;
  const openByQ = new Map<string, typeof allMistakes>();
  for (const m of allMistakes) {
    if (m.clearedAt) continue;
    const list = openByQ.get(m.questionId) ?? [];
    list.push(m);
    openByQ.set(m.questionId, list);
  }
  for (const list of openByQ.values()) {
    if (list.length <= 1) continue;
    list.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
    for (const extra of list.slice(1)) {
      mistakeStore.delete(extra.id);
    }
  }
  await txDone(mistakeTx);

  const settingsTx = db.transaction('settings', 'readwrite');
  const settingsStore = settingsTx.objectStore('settings');
  const existingSettings = await reqPromise(settingsStore.get('main'));
  if (!existingSettings) {
    const main: Settings = {
      id: 'main',
      examDate: DEFAULT_EXAM_DATE,
      sessionMinutes: 25,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    settingsStore.put(main);
  }
  await txDone(settingsTx);
}

export async function getAll<K extends StoreName>(storeName: K): Promise<AppData[K]> {
  const db = await getDb();
  const rows = await reqPromise(
    db.transaction(storeName, 'readonly').objectStore(storeName).getAll(),
  );
  return rows as AppData[K];
}

export async function loadAllData(): Promise<AppData> {
  const [
    subjects,
    topics,
    concepts,
    questions,
    attempts,
    notes,
    noteRevisions,
    assets,
    events,
    settings,
    cards,
    mistakes,
  ] = await Promise.all([
    getAll('subjects'),
    getAll('topics'),
    getAll('concepts'),
    getAll('questions'),
    getAll('attempts'),
    getAll('notes'),
    getAll('noteRevisions'),
    getAll('assets'),
    getAll('events'),
    getAll('settings'),
    getAll('cards'),
    getAll('mistakes'),
  ]);

  return {
    subjects: subjects.sort((a, b) => a.order - b.order),
    topics: topics.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
    concepts,
    questions,
    attempts,
    notes,
    noteRevisions,
    assets,
    events,
    settings,
    cards,
    mistakes,
  };
}

export async function putRecord<K extends StoreName>(
  storeName: K,
  record: AppData[K][number],
): Promise<AppData[K][number]> {
  const db = await getDb();
  const tx = db.transaction(storeName, 'readwrite');
  const next = {
    ...record,
    id: record.id || createId(),
    createdAt: (record as BaseRecord).createdAt || nowIso(),
    updatedAt: nowIso(),
  };
  tx.objectStore(storeName).put(next);
  await txDone(tx);
  return next;
}

export async function addRecord<K extends StoreName>(
  storeName: K,
  partial: Omit<AppData[K][number], 'id' | 'createdAt' | 'updatedAt'> &
    Partial<Pick<AppData[K][number], 'id' | 'createdAt' | 'updatedAt'>>,
): Promise<AppData[K][number]> {
  const record = {
    ...partial,
    id: partial.id || createId(),
    createdAt: partial.createdAt || nowIso(),
    updatedAt: nowIso(),
  } as AppData[K][number];
  return putRecord(storeName, record);
}

export async function deleteRecord(storeName: StoreName, id: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(storeName, 'readwrite');
  tx.objectStore(storeName).delete(id);
  await txDone(tx);
}

export async function deleteQuestionTransactional(questionId: string): Promise<void> {
  const db = await getDb();
  const relatedStores: StoreName[] = ['assets', 'attempts', 'events', 'cards', 'mistakes'];
  const tx = db.transaction(['questions', ...relatedStores], 'readwrite');

  const questionsStore = tx.objectStore('questions');
  const existing = await reqPromise(questionsStore.get(questionId));
  if (!existing) {
    tx.abort();
    throw new Error('Question not found.');
  }

  for (const storeName of relatedStores) {
    const store = tx.objectStore(storeName);
    const rows = (await reqPromise(store.getAll())) as Array<{ id: string; questionId?: string }>;
    for (const row of rows) {
      if (row.questionId === questionId) {
        store.delete(row.id);
      }
    }
  }

  questionsStore.delete(questionId);
  await txDone(tx);
}

export async function deleteTopicTransactional(topicId: string): Promise<void> {
  const db = await getDb();
  const linkedStores: StoreName[] = ['concepts', 'questions', 'cards', 'notes', 'noteRevisions'];
  const tx = db.transaction(['topics', ...linkedStores], 'readwrite');

  const topicsStore = tx.objectStore('topics');
  const existing = await reqPromise(topicsStore.get(topicId));
  if (!existing) {
    tx.abort();
    throw new Error('Topic not found.');
  }

  for (const storeName of linkedStores) {
    const store = tx.objectStore(storeName);
    const rows = (await reqPromise(store.getAll())) as Array<BaseRecord & { topicId?: string | null }>;
    for (const row of rows) {
      if (row.topicId === topicId) {
        store.put({ ...row, topicId: null, updatedAt: nowIso() });
      }
    }
  }

  topicsStore.delete(topicId);
  await txDone(tx);
}

export async function replaceAllData(data: AppData): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(STORE_NAMES, 'readwrite');
  for (const storeName of STORE_NAMES) {
    const store = tx.objectStore(storeName);
    store.clear();
    for (const row of data[storeName]) {
      store.put(row);
    }
  }
  await txDone(tx);
  await seedDefaults(db);
}

export async function saveQuestionScreenshots(
  questionId: string,
  files: File[],
): Promise<Asset[]> {
  const saved: Asset[] = [];
  for (const file of files) {
    const asset = await addRecord('assets', {
      questionId,
      name: file.name || `screenshot-${Date.now()}.png`,
      mimeType: file.type || 'image/png',
      size: file.size,
      blob: file,
    });
    saved.push(asset);
  }
  return saved;
}

export async function deleteAssetsByIds(assetIds: string[]): Promise<void> {
  if (!assetIds.length) return;
  const db = await getDb();
  const tx = db.transaction('assets', 'readwrite');
  const store = tx.objectStore('assets');
  for (const id of assetIds) {
    store.delete(id);
  }
  await txDone(tx);
}

export async function clearAllStudyData(): Promise<void> {
  const db = await getDb();
  const storesToClear: StoreName[] = [
    'topics',
    'concepts',
    'questions',
    'attempts',
    'notes',
    'noteRevisions',
    'assets',
    'events',
    'cards',
    'mistakes',
  ];
  const tx = db.transaction(storesToClear, 'readwrite');
  for (const storeName of storesToClear) {
    tx.objectStore(storeName).clear();
  }
  await txDone(tx);
}
