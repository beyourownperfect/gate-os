import type { Draft } from '../../data/place';
import type { TopicState } from '../../domain/log';
import type { Step, Topic } from '../../domain/topic';

// What every kind of step gets from the session.
export interface StepProps<S extends Step> {
  step: S;
  topicId: string;
  topic: Topic;
  state: TopicState;
  draft: Draft;
  setDraft: (change: Partial<Draft>) => void;
  // Save the answer. False means it was not saved, so the screen must not move on.
  answer: (a: { answer: number | number[] | null; right: boolean; sure: boolean | null; helped: boolean }) => Promise<boolean>;
  next: () => void;
}
