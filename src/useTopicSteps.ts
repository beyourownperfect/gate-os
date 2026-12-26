import { useEffect, useState } from 'react';
import { loadTopic } from './data/topics';
import type { Step } from './domain/topic';
import { useStudy } from './useStudy';

// The steps of every topic, by topic. They arrive one topic at a time.
export function useTopicSteps(): Record<string, Step[]> {
  const { topics } = useStudy();
  const [steps, setSteps] = useState<Record<string, Step[]>>({});
  useEffect(() => {
    for (const t of topics) loadTopic(t.id).then((file) => setSteps((s) => ({ ...s, [t.id]: file.steps }))).catch(() => undefined);
  }, [topics]);
  return steps;
}
