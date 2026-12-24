import type {
  AppData,
  Note,
  NoteRetention,
  NoteRevision,
  NoteRevisionOutcome,
  RecallCard,
  Topic,
} from '../types/models';
import { shortSubjectName } from '../domain/subjects';
import {
  formatShortDate,
  getNoteRevisionStats,
  getTopicStatus,
  openNoteSideWindow,
  questionDisplayLabel,
  safeUrl,
} from '../domain/study';
import { Button } from '../components/ui/Button';

interface TopicDetailViewProps {
  topic: Topic;
  data: AppData;
  onBack: () => void;
  onPracticeTopic: (topicId: string) => void;
  onEditTopic: (topic: Topic) => void;
  onDeleteTopic: (topic: Topic) => void;
  onAddNote: (topic: Topic) => void;
  onEditNote: (note: Note) => void;
  onReviseNote: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
  onRecordNoteOutcome: (
    note: Note,
    outcome: NoteRevisionOutcome,
    retention?: NoteRetention,
  ) => void;
  onDeleteNoteRevision: (revision: NoteRevision) => void;
  onDeleteCard: (card: RecallCard) => void;
  onAddQuestion: (topic: Topic) => void;
  onOpenQuestion: (questionId: string) => void;
}

function retentionText(rev: NoteRevision): string {
  if (rev.outcome === 'incomplete') return 'Left incomplete';
  if (rev.retention === 'fuzzy') return 'Complete · Fuzzy';
  if (rev.retention === 'teach') return 'Complete · Can teach it';
  if (rev.retention === 'partial') return 'Complete · Partial';
  return 'Complete revision';
}

export function TopicDetailView({
  topic,
  data,
  onBack,
  onPracticeTopic,
  onEditTopic,
  onDeleteTopic,
  onAddNote,
  onEditNote,
  onReviseNote,
  onDeleteNote,
  onRecordNoteOutcome,
  onDeleteNoteRevision,
  onDeleteCard,
  onAddQuestion,
  onOpenQuestion,
}: TopicDetailViewProps) {
  const subject = data.subjects.find((s) => s.id === topic.subjectId);
  const topicQuestions = data.questions.filter((q) => q.topicId === topic.id);
  const { status, openMistakes } = getTopicStatus(topicQuestions, data.attempts, data.mistakes);
  const statusClass = status.toLowerCase().replace(/\s+/g, '-');

  const conceptIds = new Set(data.concepts.filter((c) => c.topicId === topic.id).map((c) => c.id));
  const topicNotes = data.notes.filter(
    (n) => n.topicId === topic.id || conceptIds.has(n.conceptId),
  );
  const topicCards = data.cards.filter((c) => c.topicId === topic.id);

  return (
    <>
      <div>
        <button type="button" className="text-link" onClick={onBack}>
          ← Back to Topics
        </button>
      </div>

      <div className="page-head">
        <div>
          <p className="helper">{shortSubjectName(subject?.name)}</p>
          <h1>{topic.name}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            <span className={`status-badge ${statusClass}`}>{status}</span>
            <span className="helper">
              {topicQuestions.length} question{topicQuestions.length === 1 ? '' : 's'} ·{' '}
              {openMistakes} open mistake{openMistakes === 1 ? '' : 's'}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button variant="primary" onClick={() => onPracticeTopic(topic.id)}>
            Practise
          </Button>
          <Button onClick={() => onEditTopic(topic)}>Edit topic</Button>
          <Button variant="danger" onClick={() => onDeleteTopic(topic)}>
            Delete topic
          </Button>
        </div>
      </div>

      <section className="panel">
        <div className="page-head">
          <h2>Concept notes</h2>
          <Button size="small" onClick={() => onAddNote(topic)}>
            + Add note
          </Button>
        </div>

        {topicNotes.length === 0 ? (
          <p className="helper">No notes yet. Add a Google Sites concept-note link to include it in Today.</p>
        ) : (
          <div>
            {topicNotes.map((note) => {
              const href = safeUrl(note.url);
              const stats = getNoteRevisionStats(note.id, data.noteRevisions);
              return (
                <div key={note.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                  <div className="list-row-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <b>{note.title}</b>
                      <span className={`status-badge ${stats.statusClass}`}>{stats.status}</span>
                    </div>
                    {note.keyTrap && (
                      <span className="helper" style={{ color: 'var(--ink)' }}>
                        Trap: {note.keyTrap}
                      </span>
                    )}
                    <span className="helper">
                      {stats.completeCount} complete · {stats.incompleteCount} incomplete
                      {note.recallQuestions?.length
                        ? ` · ${note.recallQuestions.length} traversal question${note.recallQuestions.length === 1 ? '' : 's'}`
                        : ''}
                      {stats.nextDueAt ? ` · next ${formatShortDate(stats.nextDueAt)}` : ''}
                    </span>
                    {stats.history.length > 0 && (
                      <div className="history-list">
                        {stats.history.slice(0, 5).map((rev) => (
                          <div
                            key={rev.id}
                            style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
                          >
                            <span>
                              {retentionText(rev)} · {formatShortDate(rev.reviewedAt)}
                            </span>
                            <button
                              type="button"
                              className="text-link"
                              style={{ color: 'var(--vermilion)', fontSize: '0.75rem', padding: 0 }}
                              aria-label={`Delete revision from ${formatShortDate(rev.reviewedAt)}`}
                              onClick={() => onDeleteNoteRevision(rev)}
                            >
                              Delete
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="list-row-actions">
                    <Button size="small" variant="primary" onClick={() => onReviseNote(note)}>
                      Revise
                    </Button>
                    {href && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-small"
                        onClick={() => openNoteSideWindow(href)}
                      >
                        Open note ↗
                      </button>
                    )}
                    <Button
                      size="small"
                      onClick={() => onRecordNoteOutcome(note, 'incomplete')}
                    >
                      Incomplete
                    </Button>
                    <Button
                      size="small"
                      onClick={() => onRecordNoteOutcome(note, 'complete', 'fuzzy')}
                    >
                      Fuzzy
                    </Button>
                    <Button
                      size="small"
                      onClick={() => onRecordNoteOutcome(note, 'complete', 'partial')}
                    >
                      Partial
                    </Button>
                    <Button
                      size="small"
                      onClick={() => onRecordNoteOutcome(note, 'complete', 'teach')}
                    >
                      Can teach
                    </Button>
                    <Button size="small" onClick={() => onEditNote(note)}>
                      Edit
                    </Button>
                    <Button size="small" variant="danger" onClick={() => onDeleteNote(note)}>
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="page-head">
          <h2>Questions</h2>
          <Button size="small" onClick={() => onAddQuestion(topic)}>
            + Add question
          </Button>
        </div>

        {topicQuestions.length === 0 ? (
          <p className="helper">No questions linked to this topic yet.</p>
        ) : (
          <div>
            {topicQuestions.map((q) => (
              <div key={q.id} className="list-row">
                <button
                  type="button"
                  className="text-link"
                  style={{ color: 'var(--ink)' }}
                  onClick={() => onOpenQuestion(q.id)}
                >
                  {questionDisplayLabel(q)}
                </button>
                <span className="helper">{q.type}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {topicCards.length > 0 && (
        <section className="panel">
          <h2>Recall cards</h2>
          <div>
            {topicCards.map((card) => (
              <div key={card.id} className="list-row">
                <div className="list-row-main">
                  <b>{card.front}</b>
                  <span className="helper">{card.back}</span>
                </div>
                <Button
                  size="small"
                  variant="danger"
                  aria-label={`Delete card ${card.front}`}
                  onClick={() => onDeleteCard(card)}
                >
                  Delete
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
