import { useEffect, useState } from 'react';
import { keepForOffline, loadTopic } from '../data/topics';
import type { Topic } from '../domain/topic';
import { Highlighter } from '../components/Highlighter';
import { CorrectionsView } from './CorrectionsView';
import { MattersView } from './MattersView';
import { NoteView } from './NoteView';
import { SessionView } from './session/SessionView';

export function TopicView({ id, tab = 'session', step }: { id: string; tab?: string; step?: string }) {
  const [topic, setTopic] = useState<Topic | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    loadTopic(id).then((t) => { setTopic(t); keepForOffline(id, t); }).catch(() => setFailed(true));
  }, [id]);

  if (failed) return <main className="page"><h1>This topic did not load</h1><p>Check your connection and reload the page. Your answers are safe.</p><a href="#/">Back to the roadmap</a></main>;
  if (!topic) return <main className="page"><p>Loading your topic…</p></main>;

  const tabs = [
    ['session', 'Session'], ['note', 'Full note'], ...(topic.matters ? [['matters', 'What matters']] : []), ['corrections', 'What Claude changed'],
  ];
  return (
    <>
      <div className="topic-bar">
        <strong>{topic.short}</strong>
        <nav aria-label="Parts of this topic">
          {tabs.map(([key, name]) => <a key={key} href={`#/topic/${id}/${key}`} aria-current={tab === key ? 'page' : undefined}>{name}</a>)}
        </nav>
      </div>
      {tab === 'note' ? <NoteView topicId={id} topic={topic} wanted={step} />
        : tab === 'matters' && topic.matters ? <MattersView topicId={id} topic={topic} />
          : tab === 'corrections' ? <CorrectionsView topic={topic} />
            : tab === 'question' && step ? <SessionView key={step} topicId={id} topic={topic} only={step} />
              : <SessionView key={id} topicId={id} topic={topic} wanted={step} />}
      <Highlighter topicId={id} />
    </>
  );
}
