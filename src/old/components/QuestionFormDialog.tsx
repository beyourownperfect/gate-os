import { useCallback, useEffect, useRef, useState } from 'react';
import type { Asset, Question, QuestionType, Subject, Topic } from '../types/models';
import { QUESTION_TYPES } from '../types/models';
import { shortSubjectName } from '../domain/subjects';
import { safeUrl } from '../domain/study';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { Dialog } from './ui/Dialog';
import { Button } from './ui/Button';
import { Chip } from './ui/Chip';

function ThumbPreview({
  blob,
  alt,
  onRemove,
}: {
  blob: Blob;
  alt: string;
  onRemove: () => void;
}) {
  const url = useObjectUrl(blob);
  return (
    <span className="thumb-wrap">
      {url ? <img src={url} alt={alt} /> : null}
      <button
        type="button"
        className="thumb-remove"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onRemove();
        }}
        aria-label={`Remove ${alt}`}
      >
        ×
      </button>
    </span>
  );
}

interface DraftImage {
  localId: string;
  file: File;
}

export interface QuestionSavePayload {
  id?: string;
  subjectId: string;
  topicId: string | null;
  type: QuestionType;
  year?: string;
  correctAnswer: string;
  answerUrl: string;
  newFiles: File[];
  removedAssetIds: string[];
  existing?: Question;
}

interface QuestionFormDialogProps {
  subjects: Subject[];
  topics: Topic[];
  existingAssets: Asset[];
  initialQuestion?: Question | null;
  defaultSubjectId?: string;
  defaultTopicId?: string | null;
  defaultType?: QuestionType;
  onSave: (payload: QuestionSavePayload, keepOpen: boolean) => Promise<void>;
  onDelete?: (question: Question) => void;
  onClose: () => void;
}

export function QuestionFormDialog({
  subjects,
  topics,
  existingAssets,
  initialQuestion,
  defaultSubjectId,
  defaultTopicId,
  defaultType = 'MCQ',
  onSave,
  onDelete,
  onClose,
}: QuestionFormDialogProps) {
  const isEditing = Boolean(initialQuestion);
  const initialSubjectId =
    initialQuestion?.subjectId || defaultSubjectId || subjects[0]?.id || '';
  const rawInitialTopicId = initialQuestion?.topicId ?? defaultTopicId ?? '';
  const validInitialTopicId = topics.some(
    (t) => t.id === rawInitialTopicId && t.subjectId === initialSubjectId,
  )
    ? rawInitialTopicId
    : '';

  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [topicId, setTopicId] = useState<string>(validInitialTopicId);
  const [type, setType] = useState<QuestionType>(initialQuestion?.type || defaultType);
  const [year, setYear] = useState<string>(
    initialQuestion?.year ? String(initialQuestion.year) : '',
  );
  const [correctAnswer, setCorrectAnswer] = useState(initialQuestion?.correctAnswer ?? '');
  const [answerUrl, setAnswerUrl] = useState(initialQuestion?.answerUrl ?? '');
  const [showSolution, setShowSolution] = useState(Boolean(initialQuestion?.answerUrl));
  const [draftImages, setDraftImages] = useState<DraftImage[]>([]);
  const [removedAssetIds, setRemovedAssetIds] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const savedImages = existingAssets.filter(
    (a) =>
      initialQuestion &&
      a.questionId === initialQuestion.id &&
      a.mimeType.startsWith('image/') &&
      !removedAssetIds.includes(a.id),
  );

  const subjectTopics = topics.filter((t) => t.subjectId === subjectId);

  const appendFiles = useCallback((files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (!images.length) return;
    setDraftImages((prev) => [
      ...prev,
      ...images.map((file) => ({
        localId: crypto.randomUUID(),
        file,
      })),
    ]);
  }, []);

  // Single paste listener attached only while this dialog is mounted (prevents duplicate attachments).
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            files.push(
              new File([blob], `pasted-${Date.now()}-${files.length + 1}.png`, {
                type: blob.type || 'image/png',
              }),
            );
          }
        }
      }
      if (files.length > 0) {
        event.preventDefault();
        appendFiles(files);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [appendFiles]);

  const submitWith = async (keepOpen: boolean) => {
    if (!subjectId) {
      setError('Choose a subject.');
      return;
    }
    const trimmedUrl = answerUrl.trim();
    if (trimmedUrl && !safeUrl(trimmedUrl)) {
      setError('Solution link must be a valid http:// or https:// URL.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          id: initialQuestion?.id,
          subjectId,
          topicId: topicId || null,
          type,
          year: year.trim() || undefined,
          correctAnswer: correctAnswer.trim(),
          answerUrl: trimmedUrl,
          newFiles: draftImages.map((d) => d.file),
          removedAssetIds,
          existing: initialQuestion ?? undefined,
        },
        keepOpen,
      );
      if (keepOpen) {
        setDraftImages([]);
        setRemovedAssetIds([]);
        setCorrectAnswer('');
        setAnswerUrl('');
        setShowSolution(false);
      } else {
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save question.');
    } finally {
      setSaving(false);
    }
  };

  // Ctrl+Enter saves immediately.
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        void submitWith(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  const handleSelectMsq = (letter: string) => {
    const current = new Set(
      correctAnswer
        .split(/[ ,]+/)
        .map((x) => x.trim().toUpperCase())
        .filter(Boolean),
    );
    if (current.has(letter)) {
      current.delete(letter);
    } else {
      current.add(letter);
    }
    setCorrectAnswer([...current].sort().join(' '));
  };

  return (
    <Dialog title={isEditing ? 'Edit question' : 'Add question'} wide onClose={onClose}>
      <form
        ref={formRef}
        className="panel"
        style={{ border: 0, padding: 0 }}
        onSubmit={(e) => {
          e.preventDefault();
          void submitWith(false);
        }}
      >
        <div
          className={`screenshot-drop ${dragOver ? 'dragover' : ''}`}
          role="button"
          tabIndex={0}
          aria-label="Paste, drop, or choose question screenshots"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            appendFiles(Array.from(e.dataTransfer.files));
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              appendFiles(Array.from(e.target.files ?? []));
              e.target.value = '';
            }}
          />
          <strong>Paste or drop question screenshots</strong>
          <span className="helper">Click to choose · Ctrl+V to paste</span>

          {(savedImages.length > 0 || draftImages.length > 0) && (
            <div className="thumb-strip" onClick={(e) => e.stopPropagation()}>
              {savedImages.map((asset) => (
                <ThumbPreview
                  key={asset.id}
                  blob={asset.blob}
                  alt={asset.name || 'Saved screenshot'}
                  onRemove={() =>
                    setRemovedAssetIds((prev) => (prev.includes(asset.id) ? prev : [...prev, asset.id]))
                  }
                />
              ))}
              {draftImages.map((draft) => (
                <ThumbPreview
                  key={draft.localId}
                  blob={draft.file}
                  alt={draft.file.name || 'New screenshot'}
                  onRemove={() =>
                    setDraftImages((prev) => prev.filter((item) => item.localId !== draft.localId))
                  }
                />
              ))}
            </div>
          )}
        </div>

        <div className="form-group">
          <span className="form-label">Subject</span>
          <div className="chip-row subject-chip-row">
            {subjects.map((subject) => (
              <Chip
                key={subject.id}
                selected={subjectId === subject.id}
                title={subject.name}
                onClick={() => {
                  setSubjectId(subject.id);
                  setTopicId('');
                }}
              >
                {shortSubjectName(subject.name)}
              </Chip>
            ))}
          </div>
        </div>

        <div className="form-group">
          <span className="form-label">
            Topic <small className="muted">(optional)</small>
          </span>
          {subjectTopics.length > 0 ? (
            <div className="chip-row">
              {subjectTopics.map((topic) => (
                <Chip
                  key={topic.id}
                  selected={topicId === topic.id}
                  onClick={() => setTopicId((prev) => (prev === topic.id ? '' : topic.id))}
                >
                  {topic.name}
                </Chip>
              ))}
            </div>
          ) : (
            <p className="helper">No topics yet for this subject.</p>
          )}
        </div>

        <div className="form-group">
          <span className="form-label">Type</span>
          <div className="chip-row">
            {QUESTION_TYPES.map((qType) => (
              <Chip
                key={qType}
                selected={type === qType}
                onClick={() => {
                  setType(qType);
                  setCorrectAnswer('');
                }}
              >
                {qType}
              </Chip>
            ))}
          </div>
        </div>

        <div className="form-group">
          <span className="form-label">
            GATE year <small className="muted">(optional)</small>
          </span>
          <div className="chip-row">
            {['2026', '2025', '2024', '2023', '2022', '2021'].map((y) => (
              <Chip
                key={y}
                selected={year === y}
                onClick={() => setYear((prev) => (prev === y ? '' : y))}
              >
                {y}
              </Chip>
            ))}
            <input
              className="field"
              style={{ width: 92, minHeight: 36, padding: '4px 8px' }}
              inputMode="numeric"
              aria-label="Custom GATE year"
              placeholder="Other"
              value={['2026', '2025', '2024', '2023', '2022', '2021'].includes(year) ? '' : year}
              onChange={(e) => setYear(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
            />
          </div>
        </div>

        <div className="form-group">
          <span className="form-label">
            Answer <small className="muted">(optional)</small>
          </span>
          {type === 'MCQ' && (
            <div className="chip-row">
              {['A', 'B', 'C', 'D'].map((letter) => (
                <Chip
                  key={letter}
                  selected={correctAnswer === letter}
                  onClick={() => setCorrectAnswer((prev) => (prev === letter ? '' : letter))}
                >
                  {letter}
                </Chip>
              ))}
            </div>
          )}
          {type === 'MSQ' && (
            <div className="chip-row">
              {['A', 'B', 'C', 'D'].map((letter) => {
                const picked = correctAnswer
                  .split(/[ ,]+/)
                  .map((x) => x.trim().toUpperCase())
                  .includes(letter);
                return (
                  <Chip
                    key={letter}
                    selected={picked}
                    onClick={() => handleSelectMsq(letter)}
                  >
                    {letter}
                  </Chip>
                );
              })}
            </div>
          )}
          {type === 'NAT' && (
            <input
              className="field"
              aria-label="NAT answer or range"
              placeholder="Number or range (e.g. 42 or 1.5-1.6)"
              value={correctAnswer}
              onChange={(e) => setCorrectAnswer(e.target.value)}
            />
          )}
        </div>

        <div>
          {!showSolution ? (
            <button
              type="button"
              className="text-link"
              onClick={() => setShowSolution(true)}
            >
              + solution link
            </button>
          ) : (
            <div className="form-group">
              <label htmlFor="solution-url-input">Google Sites solution link (optional)</label>
              <input
                id="solution-url-input"
                className="field"
                type="url"
                inputMode="url"
                value={answerUrl}
                onChange={(e) => setAnswerUrl(e.target.value)}
                placeholder="https://sites.google.com/view/..."
              />
            </div>
          )}
        </div>

        {error && <p className="helper" style={{ color: 'var(--vermilion)' }}>{error}</p>}

        <div className="dialog-foot">
          {isEditing && initialQuestion && onDelete && (
            <Button
              variant="danger"
              onClick={() => onDelete(initialQuestion)}
              style={{ marginRight: 'auto' }}
            >
              Delete question
            </Button>
          )}
          {!isEditing && (
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => void submitWith(true)}
            >
              Save and add another
            </Button>
          )}
          <Button variant="primary" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
