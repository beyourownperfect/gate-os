import type { AppData, Asset, Mistake } from '../types/models';
import { shortSubjectName } from '../domain/subjects';
import { questionDisplayLabel } from '../domain/study';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { Button } from '../components/ui/Button';

function MistakeThumb({ asset }: { asset?: Asset }) {
  const url = useObjectUrl(asset?.blob);
  if (!url) return null;
  return <img className="question-thumb" src={url} alt="Question screenshot" />;
}

interface MistakesViewProps {
  data: AppData;
  onRetryMistake: (mistake: Mistake) => void;
  onDeleteMistake: (mistake: Mistake) => void;
  onOpenQuestion: (questionId: string) => void;
}

export function MistakesView({
  data,
  onRetryMistake,
  onDeleteMistake,
  onOpenQuestion,
}: MistakesViewProps) {
  const openMistakes = data.mistakes.filter((m) => !m.clearedAt);
  const questionsById = new Map(data.questions.map((q) => [q.id, q]));
  const subjectsById = new Map(data.subjects.map((s) => [s.id, s]));
  const topicsById = new Map(data.topics.map((t) => [t.id, t]));

  const groups = new Map<string, { label: string; items: Mistake[] }>();
  for (const mistake of openMistakes) {
    const q = questionsById.get(mistake.questionId);
    const sName = shortSubjectName(q ? subjectsById.get(q.subjectId)?.name : undefined);
    const tName = (q?.topicId && topicsById.get(q.topicId)?.name) || 'No topic';
    const key = `${q?.subjectId ?? 'none'}::${q?.topicId ?? 'none'}`;
    const existing = groups.get(key) ?? { label: `${sName} · ${tName}`, items: [] };
    existing.items.push(mistake);
    groups.set(key, existing);
  }

  return (
    <>
      <div className="page-head">
        <h1>Mistakes</h1>
      </div>

      {openMistakes.length === 0 ? (
        <div className="empty-state">
          No open mistakes. Wrong answers from study sessions will appear here for retry.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 18 }}>
          {[...groups.entries()].map(([groupKey, group]) => (
            <section key={groupKey} className="mistake-group">
              <div className="mistake-group-head">{group.label}</div>
              {group.items.map((mistake) => {
                const q = questionsById.get(mistake.questionId);
                const firstImage = q
                  ? data.assets.find(
                      (a) => a.questionId === q.id && a.mimeType.startsWith('image/'),
                    )
                  : undefined;
                const retryDays = new Set(mistake.correctRetryDays ?? []).size;
                return (
                  <article key={mistake.id} className="box mistake-card">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        minWidth: 0,
                        flex: 1,
                      }}
                    >
                      <MistakeThumb asset={firstImage} />
                      <div className="list-row-main">
                        <button
                          type="button"
                          className="text-link"
                          style={{ color: 'var(--ink)', padding: 0, textAlign: 'left' }}
                          onClick={() => q && onOpenQuestion(q.id)}
                        >
                          {q ? questionDisplayLabel(q) : 'Question'}
                        </button>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="status-badge mistake">
                            {mistake.category || 'Needs a cause'}
                          </span>
                          <span className="helper">{retryDays}/2 retry days cleared</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Button variant="primary" size="small" onClick={() => onRetryMistake(mistake)}>
                        Retry
                      </Button>
                      <Button
                        variant="danger"
                        size="small"
                        aria-label="Remove mistake"
                        onClick={() => onDeleteMistake(mistake)}
                      >
                        Delete
                      </Button>
                    </div>
                  </article>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
