import { useState } from 'react';
import type { AppData, Asset, Attempt, Question } from '../types/models';
import { shortSubjectName } from '../domain/subjects';
import { formatShortDate, questionDisplayLabel, safeUrl } from '../domain/study';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { Button } from '../components/ui/Button';

function QuestionImage({ asset }: { asset: Asset }) {
  const url = useObjectUrl(asset.blob);
  if (!url) return null;
  return <img src={url} alt={asset.name || 'Question screenshot'} />;
}

interface QuestionDetailViewProps {
  question: Question;
  data: AppData;
  onBack: () => void;
  onPractice: (question: Question) => void;
  onEdit: (question: Question) => void;
  onDelete: (question: Question) => void;
  onDeleteAttempt: (attempt: Attempt) => void;
}

export function QuestionDetailView({
  question,
  data,
  onBack,
  onPractice,
  onEdit,
  onDelete,
  onDeleteAttempt,
}: QuestionDetailViewProps) {
  const [revealed, setRevealed] = useState(false);
  const subject = data.subjects.find((s) => s.id === question.subjectId);
  const topic = data.topics.find((t) => t.id === question.topicId);
  const images = data.assets.filter(
    (a) => a.questionId === question.id && a.mimeType.startsWith('image/'),
  );
  const attempts = data.attempts
    .filter((a) => a.questionId === question.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const solutionHref = safeUrl(question.answerUrl);

  return (
    <>
      <div>
        <button type="button" className="text-link" onClick={onBack}>
          ← Back to Questions
        </button>
      </div>

      <div className="page-head">
        <div>
          <p className="helper">
            {shortSubjectName(subject?.name)} · {topic?.name || 'No topic'} · {question.type}
          </p>
          <h1>{questionDisplayLabel(question)}</h1>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button variant="primary" onClick={() => onPractice(question)}>
            Practise
          </Button>
          <Button onClick={() => onEdit(question)}>Edit</Button>
          <Button variant="danger" onClick={() => onDelete(question)}>
            Delete
          </Button>
        </div>
      </div>

      {question.statement && (
        <section className="panel">
          <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{question.statement}</p>
        </section>
      )}

      {images.length > 0 && (
        <div className="question-images-view">
          {images.map((asset) => (
            <QuestionImage key={asset.id} asset={asset} />
          ))}
        </div>
      )}

      <section className="panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {!revealed ? (
            <button type="button" className="text-link" onClick={() => setRevealed(true)}>
              Reveal answer
            </button>
          ) : (
            <div>
              <b>{question.correctAnswer || 'Self-marked (no answer key stored)'}</b>
              {question.explanation && (
                <p className="helper" style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>
                  {question.explanation}
                </p>
              )}
            </div>
          )}
          {solutionHref && (
            <a
              className="btn btn-secondary btn-small"
              href={solutionHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open solution ↗
            </a>
          )}
        </div>
      </section>

      {attempts.length > 0 && (
        <section className="panel">
          <h2>Attempt history</h2>
          <div>
            {attempts.map((a) => (
              <div key={a.id} className="list-row">
                <div className="list-row-main">
                  <b>{a.correct ? 'Correct' : 'Wrong'}</b>
                  <span className="helper">
                    {formatShortDate(a.createdAt)} · {a.confidence}
                    {a.mistakeCategory ? ` · ${a.mistakeCategory}` : ''}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="helper">
                    {Array.isArray(a.answer) ? a.answer.join(', ') : a.answer}
                  </span>
                  <Button
                    size="small"
                    variant="danger"
                    aria-label={`Delete attempt from ${formatShortDate(a.createdAt)}`}
                    onClick={() => onDeleteAttempt(a)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
