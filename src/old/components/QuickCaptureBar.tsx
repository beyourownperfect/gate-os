import React, { useEffect, useRef, useState } from 'react';
import type { QuestionType, Subject, Topic } from '../types/models';
import { QUESTION_TYPES } from '../types/models';
import { shortSubjectName } from '../domain/subjects';
import { safeUrl } from '../domain/study';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { Button } from './ui/Button';
import { Chip } from './ui/Chip';

function DraftThumb({ file, onRemove }: { file: File; onRemove: () => void }) {
  const url = useObjectUrl(file);
  return (
    <span className="thumb-wrap">
      {url ? <img src={url} alt={file.name || 'Pasted screenshot'} /> : null}
      <button
        type="button"
        className="thumb-remove"
        onClick={onRemove}
        aria-label="Remove screenshot"
      >
        ×
      </button>
    </span>
  );
}

export type QuickCaptureMode = 'question' | 'note';

export interface QuickQuestionPayload {
  subjectId: string;
  topicId: string | null;
  type: QuestionType;
  correctAnswer: string;
  answerUrl: string;
  files: File[];
}

export interface QuickNotePayload {
  subjectId: string;
  topicId: string | null;
  title: string;
  url: string;
  keyTrap: string;
}

interface QuickCaptureBarProps {
  subjects: Subject[];
  topics: Topic[];
  defaultSubjectId: string;
  defaultType: QuestionType;
  pastedFiles: File[];
  pastedUrl?: { url: string; title?: string } | null;
  onClearPastedFiles: () => void;
  onClearPastedUrl?: () => void;
  onSaveQuestion: (payload: QuickQuestionPayload) => Promise<void>;
  onSaveNote: (payload: QuickNotePayload) => Promise<void>;
  onClose?: () => void;
}

export function QuickCaptureBar({
  subjects,
  topics,
  defaultSubjectId,
  defaultType,
  pastedFiles,
  pastedUrl,
  onClearPastedFiles,
  onClearPastedUrl,
  onSaveQuestion,
  onSaveNote,
  onClose,
}: QuickCaptureBarProps) {
  const [expanded, setExpanded] = useState(pastedFiles.length > 0);
  const [mode, setMode] = useState<QuickCaptureMode>('question');
  const [subjectId, setSubjectId] = useState(defaultSubjectId || subjects[0]?.id || '');
  const [topicId, setTopicId] = useState('');
  const [type, setType] = useState<QuestionType>(defaultType || 'MCQ');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [answerUrl, setAnswerUrl] = useState('');
  const [files, setFiles] = useState<File[]>(pastedFiles);

  // Concept note fields
  const [noteTitle, setNoteTitle] = useState('');
  const [noteUrl, setNoteUrl] = useState('');
  const [keyTrap, setKeyTrap] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const noteTitleRef = useRef<HTMLInputElement>(null);

  // Sync incoming global paste files and auto-switch to Question mode.
  useEffect(() => {
    if (pastedFiles.length > 0) {
      setFiles((prev) => [...prev, ...pastedFiles]);
      setMode('question');
      setExpanded(true);
      onClearPastedFiles();
    }
  }, [pastedFiles, onClearPastedFiles]);

  // Sync incoming global pasted/shared URL and auto-switch to Concept note mode.
  useEffect(() => {
    if (pastedUrl?.url) {
      setNoteUrl(pastedUrl.url);
      if (pastedUrl.title && !noteTitle.trim()) {
        setNoteTitle(pastedUrl.title);
      }
      setMode('note');
      setExpanded(true);
      onClearPastedUrl?.();
    }
  }, [pastedUrl, noteTitle, onClearPastedUrl]);

  useEffect(() => {
    if (expanded && mode === 'note') {
      noteTitleRef.current?.focus();
    }
  }, [expanded, mode]);

  const subjectTopics = topics.filter((t) => t.subjectId === subjectId);

  const resetForm = () => {
    setFiles([]);
    setCorrectAnswer('');
    setAnswerUrl('');
    setNoteTitle('');
    setNoteUrl('');
    setKeyTrap('');
    setTopicId('');
    setError(null);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!subjectId) {
      setError('Choose a subject.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      if (mode === 'question') {
        const trimmedUrl = answerUrl.trim();
        if (trimmedUrl && !safeUrl(trimmedUrl)) {
          setError('Solution link must be a valid http:// or https:// URL.');
          return;
        }
        await onSaveQuestion({
          subjectId,
          topicId: topicId || null,
          type,
          correctAnswer: correctAnswer.trim(),
          answerUrl: trimmedUrl,
          files,
        });
      } else {
        const trimmedTitle = noteTitle.trim();
        if (!trimmedTitle) {
          setError('Enter a concept note title.');
          noteTitleRef.current?.focus();
          return;
        }
        const trimmedUrl = noteUrl.trim();
        if (trimmedUrl && !safeUrl(trimmedUrl)) {
          setError('Note link must be a valid http:// or https:// URL.');
          return;
        }
        await onSaveNote({
          subjectId,
          topicId: topicId || null,
          title: trimmedTitle,
          url: trimmedUrl,
          keyTrap: keyTrap.trim(),
        });
      }
      resetForm();
      setExpanded(false);
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  if (!expanded) {
    return (
      <div
        className="quick-capture-strip"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const dropped = Array.from(e.dataTransfer.files).filter((f) =>
            f.type.startsWith('image/'),
          );
          if (dropped.length) {
            setFiles(dropped);
            setMode('question');
            setExpanded(true);
          }
        }}
      >
        <span className="helper">
          Quick capture: <b>Ctrl+V</b> a screenshot or link
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Button
            size="small"
            onClick={() => {
              setMode('question');
              setExpanded(true);
            }}
          >
            + Question
          </Button>
          <Button
            size="small"
            onClick={() => {
              setMode('note');
              setExpanded(true);
            }}
          >
            + Concept note
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="box quick-capture-open"
      onSubmit={(e) => void handleSubmit(e)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          resetForm();
          setExpanded(false);
          onClose?.();
        } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          void handleSubmit();
        }
      }}
    >
      <div className="quick-capture-head">
        <div className="chip-row" role="group" aria-label="Capture type">
          <Chip selected={mode === 'question'} onClick={() => setMode('question')}>
            Question
          </Chip>
          <Chip selected={mode === 'note'} onClick={() => setMode('note')}>
            Concept note
          </Chip>
        </div>
        <button
          type="button"
          className="dialog-close"
          style={{ width: 32, height: 32 }}
          aria-label="Close quick capture"
          onClick={() => {
            resetForm();
            setExpanded(false);
            onClose?.();
          }}
        >
          ×
        </button>
      </div>

      {mode === 'question' ? (
        <div className="quick-capture-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? []).filter((f) =>
                  f.type.startsWith('image/'),
                );
                if (picked.length) setFiles((prev) => [...prev, ...picked]);
                e.target.value = '';
              }}
            />
            <Button size="small" onClick={() => fileInputRef.current?.click()}>
              {files.length ? '+ More screenshots' : '+ Screenshot'}
            </Button>
            {files.map((file, idx) => (
              <DraftThumb
                key={`${file.name}-${idx}`}
                file={file}
                onRemove={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
              />
            ))}
          </div>

          <div className="chip-row subject-chip-row">
            {subjects.map((s) => (
              <Chip
                key={s.id}
                selected={subjectId === s.id}
                title={s.name}
                onClick={() => {
                  setSubjectId(s.id);
                  setTopicId('');
                }}
              >
                {shortSubjectName(s.name)}
              </Chip>
            ))}
          </div>

          {subjectTopics.length > 0 && (
            <div className="chip-row">
              {subjectTopics.map((t) => (
                <Chip
                  key={t.id}
                  selected={topicId === t.id}
                  onClick={() => setTopicId((prev) => (prev === t.id ? '' : t.id))}
                >
                  {t.name}
                </Chip>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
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

            {type === 'NAT' ? (
              <input
                className="field"
                style={{ width: 140, minHeight: 36, padding: '4px 8px' }}
                placeholder="Answer (opt)"
                aria-label="Optional NAT answer"
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
              />
            ) : (
              <div className="chip-row">
                {['A', 'B', 'C', 'D'].map((letter) => {
                  const selected =
                    type === 'MSQ'
                      ? correctAnswer.split(/[ ,]+/).includes(letter)
                      : correctAnswer === letter;
                  return (
                    <Chip
                      key={letter}
                      selected={selected}
                      onClick={() => {
                        if (type === 'MSQ') {
                          const set = new Set(correctAnswer.split(/[ ,]+/).filter(Boolean));
                          if (set.has(letter)) set.delete(letter);
                          else set.add(letter);
                          setCorrectAnswer([...set].sort().join(' '));
                        } else {
                          setCorrectAnswer((prev) => (prev === letter ? '' : letter));
                        }
                      }}
                    >
                      {letter}
                    </Chip>
                  );
                })}
              </div>
            )}

            <input
              className="field"
              style={{ flex: 1, minWidth: 160, minHeight: 36, padding: '4px 8px' }}
              type="url"
              placeholder="Solution link (optional)"
              aria-label="Optional Google Sites solution link"
              value={answerUrl}
              onChange={(e) => setAnswerUrl(e.target.value)}
            />
          </div>
        </div>
      ) : (
        <div className="quick-capture-body">
          <input
            ref={noteTitleRef}
            className="field"
            placeholder="Concept note title (e.g. Banker's algorithm)"
            aria-label="Concept note title"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
          />

          <div className="chip-row subject-chip-row">
            {subjects.map((s) => (
              <Chip
                key={s.id}
                selected={subjectId === s.id}
                title={s.name}
                onClick={() => {
                  setSubjectId(s.id);
                  setTopicId('');
                }}
              >
                {shortSubjectName(s.name)}
              </Chip>
            ))}
          </div>

          {subjectTopics.length > 0 && (
            <div className="chip-row">
              {subjectTopics.map((t) => (
                <Chip
                  key={t.id}
                  selected={topicId === t.id}
                  onClick={() => setTopicId((prev) => (prev === t.id ? '' : t.id))}
                >
                  {t.name}
                </Chip>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              className="field"
              style={{ flex: 1, minWidth: 180 }}
              type="url"
              placeholder="Google Sites link (optional)"
              aria-label="Optional Google Sites link"
              value={noteUrl}
              onChange={(e) => setNoteUrl(e.target.value)}
            />
            <input
              className="field"
              style={{ flex: 1, minWidth: 180 }}
              placeholder="Key trap / contrast (optional)"
              aria-label="Optional key trap"
              value={keyTrap}
              onChange={(e) => setKeyTrap(e.target.value)}
            />
          </div>
        </div>
      )}

      {error && (
        <p className="helper" style={{ color: 'var(--vermilion)' }}>
          {error}
        </p>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="helper">
          {mode === 'question' ? 'Press Enter to save · details can be added later' : 'Saved notes can be revised immediately'}
        </span>
        <Button variant="primary" size="small" type="submit" disabled={saving}>
          {saving ? 'Saving…' : mode === 'question' ? 'Save question' : 'Save note'}
        </Button>
      </div>
    </form>
  );
}
