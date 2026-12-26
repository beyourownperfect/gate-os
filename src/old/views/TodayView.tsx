import type { AppData, QueueItem } from '../types/models';
import { DEFAULT_EXAM_DATE } from '../types/models';
import { shortSubjectName } from '../domain/subjects';
import {
  buildExamPunchCard,
  buildQueue,
  dayOf,
  daysBetween,
  getCompletedRoundsToday,
  getTopicStatus,
  isNoteDueForRevision,
  isQuestionDue,
  questionDisplayLabel,
  todayKey,
} from '../domain/study';
import { Button } from '../components/ui/Button';

export type QueueFilter = 'all' | 'mistakes' | 'notes' | 'due-questions' | 'new-questions';

interface TodayViewProps {
  data: AppData;
  onStartQueue: (filter: QueueFilter) => void;
  onStartSingleItem: (item: QueueItem) => void;
  onOpenSubjectTopics: (subjectId: string) => void;
  onNavigateMistakes: () => void;
}

export function TodayView({
  data,
  onStartQueue,
  onStartSingleItem,
  onOpenSubjectTopics,
  onNavigateMistakes,
}: TodayViewProps) {
  const today = todayKey();
  const settings = data.settings.find((s) => s.id === 'main');
  const examDate = settings?.examDate || DEFAULT_EXAM_DATE;
  const daysLeft = Math.max(0, daysBetween(today, examDate));

  const dueMistakes = data.mistakes.filter((m) => !m.clearedAt && dayOf(m.dueAt) <= today);
  const dueNotes = data.notes.filter((n) => isNoteDueForRevision(n, data.noteRevisions, today));
  const dueQuestions = data.questions.filter((q) => isQuestionDue(q, today));
  const newQuestions = data.questions.filter((q) => !q.lastAttemptAt && !isQuestionDue(q, today));
  const rounds = getCompletedRoundsToday(data.events, today);

  const fullQueue = buildQueue({
    minutes: 0,
    questions: data.questions,
    attempts: data.attempts,
    cards: data.cards,
    mistakes: data.mistakes,
    notes: data.notes,
    noteRevisions: data.noteRevisions,
    events: data.events,
    today,
    examDate,
  });

  const questionsById = new Map(data.questions.map((q) => [q.id, q]));
  const notesById = new Map(data.notes.map((n) => [n.id, n]));
  const cardsById = new Map(data.cards.map((c) => [c.id, c]));
  const topicsById = new Map(data.topics.map((t) => [t.id, t]));

  const todayEvents = data.events.filter((e) => dayOf(e.completedAt) === today);
  const doneQuestions = todayEvents.filter((e) => e.type === 'question').length;
  const doneNotes = todayEvents.filter((e) => e.type === 'note').length;
  const doneCards = todayEvents.filter((e) => e.type === 'card').length;
  const logParts: string[] = [];
  if (doneQuestions) logParts.push(`${doneQuestions} question${doneQuestions === 1 ? '' : 's'}`);
  if (doneNotes) logParts.push(`${doneNotes} note${doneNotes === 1 ? '' : 's'}`);
  if (doneCards) logParts.push(`${doneCards} card${doneCards === 1 ? '' : 's'}`);

  // Subject readiness: only show subjects that have topics (or top active ones)
  const subjectStats = data.subjects
    .map((subject) => {
      const sTopics = data.topics.filter((t) => t.subjectId === subject.id);
      if (sTopics.length === 0) return null;
      const statuses = sTopics.map((t) =>
        getTopicStatus(
          data.questions.filter((q) => q.topicId === t.id),
          data.attempts,
          data.mistakes,
        ),
      );
      const retained = statuses.filter((s) => s.status === 'Retained').length;
      const practised = statuses.filter(
        (s) => s.status === 'Practised' || s.status === 'Retained',
      ).length;
      const openMistakes = statuses.reduce((sum, s) => sum + s.openMistakes, 0);
      const pct = Math.round((practised / sTopics.length) * 100);
      return { subject, total: sTopics.length, retained, practised, openMistakes, pct };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const upNext = fullQueue.slice(0, 5);
  const firstItem = fullQueue[0] ?? null;
  const punchCard = buildExamPunchCard(data.events, today, examDate, 42);

  const renderItemMeta = (item: QueueItem): { title: string; badge: string; badgeClass: string; sub: string } => {
    if (item.kind === 'note' && item.noteId) {
      const n = notesById.get(item.noteId);
      const t = n?.topicId ? topicsById.get(n.topicId) : undefined;
      return {
        title: n?.title || 'Concept note',
        badge: 'Note',
        badgeClass: 'practised',
        sub: t?.name || 'Concept revision',
      };
    }
    if (item.kind === 'card' && item.cardId) {
      const c = cardsById.get(item.cardId);
      return {
        title: c?.front || 'Recall card',
        badge: 'Card',
        badgeClass: 'studied',
        sub: c?.back || 'Recall cue',
      };
    }
    const q = item.questionId ? questionsById.get(item.questionId) : undefined;
    const t = q?.topicId ? topicsById.get(q.topicId) : undefined;
    return {
      title: q ? questionDisplayLabel(q) : 'Question',
      badge: item.kind === 'mistake' ? 'Mistake' : q?.type || 'Question',
      badgeClass: item.kind === 'mistake' ? 'mistake' : 'retained',
      sub: t?.name || 'No topic',
    };
  };

  return (
    <section className="dash-page">
      <div className="dash-hero box">
        <div>
          <p className="days-line">{daysLeft} days left until GATE</p>
          <h1>Today</h1>
          <div className="round-dots" aria-label={`${rounds} of 4 review rounds done today`}>
            {[0, 1, 2, 3].map((idx) => (
              <span key={idx} className={`round-dot ${rounds > idx ? 'done' : ''}`} />
            ))}
            <span className="helper">
              {rounds}/4 today{logParts.length > 0 ? ` · ${logParts.join(' · ')}` : ''}
            </span>
          </div>
        </div>

        <Button
          variant="primary"
          disabled={fullQueue.length === 0}
          onClick={() => onStartQueue('all')}
        >
          Start review ({fullQueue.length})
        </Button>
      </div>

      {firstItem && (() => {
        const info = renderItemMeta(firstItem);
        const cta =
          firstItem.kind === 'note'
            ? 'Revise now'
            : firstItem.kind === 'card'
              ? 'Flip card'
              : 'Solve now';
        return (
          <div className="live-first-card">
            <div className="live-first-main">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className={`status-badge ${info.badgeClass}`}>{info.badge}</span>
                <span className="helper" style={{ fontWeight: 700, color: 'var(--ink)' }}>
                  Next 1-minute win
                </span>
              </div>
              <b style={{ fontSize: '1.04rem' }}>{info.title}</b>
              <span className="helper">{info.sub}</span>
            </div>
            <Button variant="primary" onClick={() => onStartSingleItem(firstItem)}>
              {cta} →
            </Button>
          </div>
        );
      })()}

      <div className="dash-tile-grid" role="group" aria-label="Quick review queues">
        <button
          type="button"
          className={`dash-tile ${dueMistakes.length > 0 ? 'tone-mistake' : ''}`}
          onClick={() =>
            dueMistakes.length > 0 ? onStartQueue('mistakes') : onNavigateMistakes()
          }
        >
          <b>{dueMistakes.length}</b>
          <span>Due mistakes</span>
        </button>

        <button
          type="button"
          className={`dash-tile ${dueNotes.length > 0 ? 'tone-note' : ''}`}
          disabled={dueNotes.length === 0}
          onClick={() => onStartQueue('notes')}
        >
          <b>{dueNotes.length}</b>
          <span>Due notes</span>
        </button>

        <button
          type="button"
          className={`dash-tile ${dueQuestions.length > 0 ? 'tone-due' : ''}`}
          disabled={dueQuestions.length === 0}
          onClick={() => onStartQueue('due-questions')}
        >
          <b>{dueQuestions.length}</b>
          <span>Due questions</span>
        </button>

        <button
          type="button"
          className={`dash-tile ${newQuestions.length > 0 ? 'tone-new' : ''}`}
          disabled={newQuestions.length === 0}
          onClick={() => onStartQueue('new-questions')}
        >
          <b>{newQuestions.length}</b>
          <span>New questions</span>
        </button>
      </div>

      <div className="dash-split">
        <section className="panel">
          <div className="page-head">
            <h2>Up next</h2>
            {fullQueue.length > 5 && (
              <span className="helper">{fullQueue.length - 5} more waiting</span>
            )}
          </div>

          {upNext.length === 0 ? (
            <p className="helper">
              Nothing waiting right now. Add a topic note or question to populate your queue.
            </p>
          ) : (
            <div>
              {upNext.map((item) => {
                const info = renderItemMeta(item);
                return (
                  <div key={`${item.kind}-${item.id}`} className="list-row">
                    <div className="list-row-main">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span className={`status-badge ${info.badgeClass}`}>{info.badge}</span>
                        <b>{info.title}</b>
                      </div>
                      <span className="helper">{info.sub}</span>
                    </div>
                    <Button size="small" onClick={() => onStartSingleItem(item)}>
                      Open
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel">
          <h2>Subject readiness</h2>
          {subjectStats.length === 0 ? (
            <p className="helper">Create topics to see subject progress here.</p>
          ) : (
            <div className="readiness-list">
              {subjectStats.map(({ subject, total, practised, retained, openMistakes, pct }) => (
                <button
                  key={subject.id}
                  type="button"
                  className="readiness-row"
                  onClick={() => onOpenSubjectTopics(subject.id)}
                >
                  <div className="readiness-head">
                    <b>{shortSubjectName(subject.name)}</b>
                    <span className="helper">
                      {practised}/{total} practised
                      {retained > 0 ? ` · ${retained} retained` : ''}
                      {openMistakes > 0 ? ` · ${openMistakes} mistake${openMistakes === 1 ? '' : 's'}` : ''}
                    </span>
                  </div>
                  <div className="progress">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="panel punch-card">
        <div className="page-head">
          <h2>Exam punch card</h2>
          <span className="helper">
            {punchCard.stampedCount} active day{punchCard.stampedCount === 1 ? '' : 's'} stamped · no guilt streaks
          </span>
        </div>
        <div className="punch-grid" aria-label="42-day exam punch card">
          {punchCard.days.map((d) => (
            <span
              key={d.day}
              title={d.day}
              className={[
                'punch-cell',
                d.stamped ? 'stamped' : '',
                d.isToday ? 'today' : '',
                d.isFuture ? 'future' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            />
          ))}
        </div>
      </section>
    </section>
  );
}
