// How far you are in each topic, read from the log.
import { useMemo } from 'react';
import { countSteps, topicState, type Counts } from './domain/log';
import { questionPages } from './domain/paper';
import type { TopicEntry } from './domain/topic';
import { useStudy } from './useStudy';
import { useTopicSteps } from './useTopicSteps';

export interface Session { entry: TopicEntry; counts: Counts; started: boolean; finished: boolean; lastAt: string }

export function useSessions(): { sessions: Session[]; pages: Map<string, string> } {
  const { topics, log } = useStudy(), steps = useTopicSteps();
  const pages = useMemo(() => questionPages(steps), [steps]);
  const sessions = topics.map((entry) => {
    const mine = log.filter((e) => e.topic === entry.id && e.kind === 'answer');
    const list = steps[entry.id] ?? [], results = topicState(log, entry.id).results;
    return {
      entry, started: mine.length > 0, lastAt: mine.at(-1)?.at ?? '',
      counts: list.length ? countSteps(list, results) : { explained: 0, toExplain: entry.explain, solved: 0, toSolve: entry.solve },
      finished: list.length > 0 && list.every((s) => results[s.id] === 'ok'),
    };
  });
  return { sessions, pages };
}

export const linesOf = (s: Session) => s.entry.lines.map((l) => `${s.entry.subject}: ${l}`);
