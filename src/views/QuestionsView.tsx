import type { AppData, Asset, Question } from '../types/models';
import { isQuestionDue, questionDisplayLabel, todayKey } from '../domain/study';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { SubjectChipRow } from '../components/SubjectChipRow';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';

export type QuestionStatusFilter = 'All' | 'New' | 'Due' | 'Mistakes';

function QuestionThumb({ asset }: { asset?: Asset }) {
  const url = useObjectUrl(asset?.blob);
  if (!url) {
    return (
      <span className="question-thumb placeholder" aria-hidden="true">
        ▤
      </span>
    );
  }
  return <img className="question-thumb" src={url} alt="Question screenshot" />;
}

interface QuestionsViewProps {
  data: AppData;
  selectedSubjectId: string;
  statusFilter: QuestionStatusFilter;
  search: string;
  onSelectSubject: (subjectId: string) => void;
  onSelectStatus: (status: QuestionStatusFilter) => void;
  onSearchChange: (term: string) => void;
  onAddQuestion: () => void;
  onOpenQuestion: (question: Question) => void;
}

const STATUS_FILTERS: QuestionStatusFilter[] = ['All', 'New', 'Due', 'Mistakes'];

export function QuestionsView({
  data,
  selectedSubjectId,
  statusFilter,
  search,
  onSelectSubject,
  onSelectStatus,
  onSearchChange,
  onAddQuestion,
  onOpenQuestion,
}: QuestionsViewProps) {
  const today = todayKey();
  const counts: Record<string, number> = {};
  for (const s of data.subjects) {
    counts[s.id] = data.questions.filter((q) => q.subjectId === s.id).length;
  }

  const openMistakeQIds = new Set(
    data.mistakes.filter((m) => !m.clearedAt).map((m) => m.questionId),
  );
  const term = search.trim().toLowerCase();

  const filtered = data.questions.filter((q) => {
    if (selectedSubjectId && q.subjectId !== selectedSubjectId) return false;
    if (statusFilter === 'New' && q.lastAttemptAt) return false;
    if (statusFilter === 'Due' && !isQuestionDue(q, today)) return false;
    if (statusFilter === 'Mistakes' && !openMistakeQIds.has(q.id)) return false;
    if (term) {
      const hay = `${questionDisplayLabel(q)} ${q.title ?? ''} ${q.statement ?? ''}`.toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  const topicNameById = new Map(data.topics.map((t) => [t.id, t.name]));

  return (
    <>
      <div className="page-head">
        <h1>Questions</h1>
        <Button variant="primary" onClick={onAddQuestion}>
          + Add Question
        </Button>
      </div>

      <SubjectChipRow
        subjects={data.subjects}
        selectedId={selectedSubjectId}
        onSelect={onSelectSubject}
        counts={counts}
        totalCount={data.questions.length}
        ariaLabel="Filter questions by subject"
      />

      <div className="chip-row" role="group" aria-label="Filter questions by status">
        {STATUS_FILTERS.map((status) => (
          <Chip
            key={status}
            selected={statusFilter === status}
            onClick={() => onSelectStatus(status)}
          >
            {status}
          </Chip>
        ))}
      </div>

      <input
        className="field"
        type="search"
        aria-label="Search questions"
        placeholder="Search questions"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />

      {filtered.length === 0 ? (
        <div className="empty-state">
          {data.questions.length === 0
            ? 'No questions yet. Use + Add Question to save a screenshot.'
            : 'No questions match your current filter.'}
        </div>
      ) : (
        <div className="card-grid">
          {filtered.map((q) => {
            const firstImage = data.assets.find(
              (a) => a.questionId === q.id && a.mimeType.startsWith('image/'),
            );
            const stateLabel = openMistakeQIds.has(q.id)
              ? 'Mistake'
              : isQuestionDue(q, today)
                ? 'Due'
                : q.lastAttemptAt
                  ? 'Practised'
                  : 'New';
            return (
              <button
                key={q.id}
                type="button"
                className="question-card"
                onClick={() => onOpenQuestion(q)}
              >
                <QuestionThumb asset={firstImage} />
                <span className="question-card-main">
                  <b>{questionDisplayLabel(q)}</b>
                  <small>
                    {(q.topicId && topicNameById.get(q.topicId)) || 'No topic'} · {q.type} ·{' '}
                    {stateLabel}
                  </small>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
