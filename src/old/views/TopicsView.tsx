import type { AppData, Topic } from '../types/models';
import { getTopicStatus, safeUrl } from '../domain/study';
import { SubjectChipRow } from '../components/SubjectChipRow';
import { Button } from '../components/ui/Button';

interface TopicsViewProps {
  data: AppData;
  selectedSubjectId: string;
  search: string;
  onSelectSubject: (subjectId: string) => void;
  onSearchChange: (term: string) => void;
  onAddTopic: () => void;
  onOpenTopic: (topicId: string) => void;
  onEditTopic: (topic: Topic) => void;
  onDeleteTopic: (topic: Topic) => void;
}

export function TopicsView({
  data,
  selectedSubjectId,
  search,
  onSelectSubject,
  onSearchChange,
  onAddTopic,
  onOpenTopic,
  onEditTopic,
  onDeleteTopic,
}: TopicsViewProps) {
  const term = search.trim().toLowerCase();
  const filteredTopics = data.topics.filter(
    (t) =>
      (!selectedSubjectId || t.subjectId === selectedSubjectId) &&
      (!term || t.name.toLowerCase().includes(term)),
  );

  const topicStatuses = filteredTopics.map((topic) =>
    getTopicStatus(
      data.questions.filter((q) => q.topicId === topic.id),
      data.attempts,
      data.mistakes,
    ),
  );
  const retainedCount = topicStatuses.filter((s) => s.status === 'Retained').length;
  const practisedCount = topicStatuses.filter(
    (s) => s.status === 'Practised' || s.status === 'Retained',
  ).length;
  const progressPct = filteredTopics.length
    ? Math.round((practisedCount / filteredTopics.length) * 100)
    : 0;

  return (
    <>
      <div className="page-head">
        <h1>Topics</h1>
        <Button variant="primary" onClick={onAddTopic}>
          + Add topic
        </Button>
      </div>

      <SubjectChipRow
        subjects={data.subjects}
        selectedId={selectedSubjectId}
        onSelect={onSelectSubject}
        ariaLabel="Filter topics by subject"
      />

      {filteredTopics.length > 0 && (
        <div className="subject-progress-bar">
          <span>
            <b>
              {practisedCount}/{filteredTopics.length}
            </b>{' '}
            practised{retainedCount > 0 ? ` · ${retainedCount} retained` : ''}
          </span>
          <div className="progress" aria-label={`${progressPct}% topics practised or retained`}>
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}

      <input
        className="field"
        type="search"
        aria-label="Find a topic"
        placeholder="Find a topic"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />

      {filteredTopics.length === 0 ? (
        <div className="empty-state">
          {data.topics.length === 0
            ? 'No topics yet. Add your first topic to start organizing notes and questions.'
            : 'No topics match your current filter.'}
        </div>
      ) : (
        <div className="card-grid">
          {filteredTopics.map((topic) => {
            const topicQuestions = data.questions.filter((q) => q.topicId === topic.id);
            const { status, openMistakes } = getTopicStatus(
              topicQuestions,
              data.attempts,
              data.mistakes,
            );
            const statusClass = status.toLowerCase().replace(/\s+/g, '-');
            const conceptIds = new Set(
              data.concepts.filter((c) => c.topicId === topic.id).map((c) => c.id),
            );
            const firstLinkedNote = data.notes.find(
              (n) => (n.topicId === topic.id || conceptIds.has(n.conceptId)) && safeUrl(n.url),
            );
            const safeNoteHref = safeUrl(firstLinkedNote?.url);

            return (
              <article key={topic.id} className={`topic-tile ${statusClass}`}>
                <button
                  type="button"
                  className="topic-tile-open"
                  onClick={() => onOpenTopic(topic.id)}
                >
                  <b>{topic.name}</b>
                  <span className={`status-badge ${statusClass}`}>{status}</span>
                  <span className="topic-tile-meta">
                    {topicQuestions.length} question{topicQuestions.length === 1 ? '' : 's'} ·{' '}
                    {openMistakes} open mistake{openMistakes === 1 ? '' : 's'}
                  </span>
                </button>

                <div className="topic-tile-actions">
                  {safeNoteHref && (
                    <a
                      className="btn btn-secondary btn-small"
                      href={safeNoteHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Notes ↗
                    </a>
                  )}
                  <Button size="small" onClick={() => onEditTopic(topic)}>
                    Edit
                  </Button>
                  <Button
                    size="small"
                    variant="danger"
                    aria-label={`Delete ${topic.name}`}
                    onClick={() => onDeleteTopic(topic)}
                  >
                    Delete
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
