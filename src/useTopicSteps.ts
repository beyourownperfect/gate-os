import { useEffect, useMemo, useState } from 'react';
import { loadTopic } from './data/topics';
import type { Step, Topic } from './domain/topic';
import { useStudy } from './useStudy';

// The file of every topic, by topic. They arrive one topic at a time.
export function useTopicFiles(): Record<string, Topic> {
  const { topics } = useStudy();
  const [files, setFiles] = useState<Record<string, Topic>>({});
  useEffect(() => {
    for (const t of topics) loadTopic(t.id).then((file) => setFiles((all) => ({ ...all, [t.id]: file }))).catch(() => undefined);
  }, [topics]);
  return files;
}

export function useTopicSteps(): Record<string, Step[]> {
  const files = useTopicFiles();
  return useMemo(() => Object.fromEntries(Object.entries(files).map(([id, file]) => [id, file.steps])), [files]);
}
