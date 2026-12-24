import React, { useEffect, useRef, useState } from 'react';
import type { Note, RecallQuestion } from '../types/models';
import { safeUrl } from '../domain/study';
import { Dialog } from './ui/Dialog';
import { Button } from './ui/Button';

interface NoteFormDialogProps {
  initialNote?: Note | null;
  onSave: (values: {
    id?: string;
    title: string;
    url: string;
    keyTrap: string;
    recallSkeleton: string;
    recallQuestions: RecallQuestion[];
  }) => Promise<void>;
  onClose: () => void;
}

export function NoteFormDialog({ initialNote, onSave, onClose }: NoteFormDialogProps) {
  const [title, setTitle] = useState(initialNote?.title ?? '');
  const [url, setUrl] = useState(initialNote?.url ?? '');
  const [keyTrap, setKeyTrap] = useState(initialNote?.keyTrap ?? '');
  const [recallSkeleton, setRecallSkeleton] = useState(initialNote?.recallSkeleton ?? '');
  const [recallQuestions, setRecallQuestions] = useState<RecallQuestion[]>(
    initialNote?.recallQuestions ?? [],
  );
  const [newPrompt, setNewPrompt] = useState('');
  const [newHint, setNewHint] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const addQuestion = () => {
    const trimmed = newPrompt.trim();
    if (!trimmed) return;
    setRecallQuestions((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        prompt: trimmed,
        hint: newHint.trim() || undefined,
      },
    ]);
    setNewPrompt('');
    setNewHint('');
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= recallQuestions.length) return;
    setRecallQuestions((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedUrl = url.trim();
    if (!trimmedTitle) {
      setError('Enter a note title.');
      titleRef.current?.focus();
      return;
    }
    if (trimmedUrl && !safeUrl(trimmedUrl)) {
      setError('Enter a valid http:// or https:// URL.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({
        id: initialNote?.id,
        title: trimmedTitle,
        url: trimmedUrl,
        keyTrap: keyTrap.trim(),
        recallSkeleton: recallSkeleton.trim(),
        recallQuestions,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save note.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog title={initialNote ? 'Edit note' : 'Add note'} wide onClose={onClose}>
      <form onSubmit={handleSubmit} className="panel" style={{ border: 0, padding: 0 }}>
        <div className="form-group">
          <label htmlFor="note-title-input">Note title</label>
          <input
            ref={titleRef}
            id="note-title-input"
            className="field"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Associative mapping summary"
          />
        </div>

        <div className="form-group">
          <label htmlFor="note-url-input">Google Sites link (optional)</label>
          <input
            id="note-url-input"
            className="field"
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://sites.google.com/view/..."
          />
          <p className="helper">
            Google Sites blocks embedding in iframes; use Open side-by-side ↗ during study sessions.
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="note-trap-input">Key contrast / GATE trap (optional)</label>
          <input
            id="note-trap-input"
            className="field"
            value={keyTrap}
            onChange={(e) => setKeyTrap(e.target.value)}
            placeholder="e.g. Tag bits shrink as associativity drops"
          />
        </div>

        <div className="form-group traversal-editor">
          <span className="form-label">
            Traversal questions <small className="muted">(step through before viewing note)</small>
          </span>

          {recallQuestions.map((q, idx) => (
            <div key={q.id} className="traversal-row">
              <div className="traversal-row-text">
                <b style={{ fontSize: '0.88rem' }}>
                  {idx + 1}. {q.prompt}
                </b>
                {q.hint && <span className="helper">Hint: {q.hint}</span>}
              </div>
              <Button
                size="small"
                disabled={idx === 0}
                aria-label="Move question up"
                onClick={() => moveQuestion(idx, -1)}
              >
                ↑
              </Button>
              <Button
                size="small"
                disabled={idx === recallQuestions.length - 1}
                aria-label="Move question down"
                onClick={() => moveQuestion(idx, 1)}
              >
                ↓
              </Button>
              <Button
                size="small"
                variant="danger"
                aria-label="Delete traversal question"
                onClick={() =>
                  setRecallQuestions((prev) => prev.filter((item) => item.id !== q.id))
                }
              >
                ×
              </Button>
            </div>
          ))}

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <input
              className="field"
              style={{ flex: 2, minWidth: 180 }}
              placeholder="Add a recall question (e.g. How do index bits change?)"
              aria-label="New traversal question"
              value={newPrompt}
              onChange={(e) => setNewPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addQuestion();
                }
              }}
            />
            <input
              className="field"
              style={{ flex: 1, minWidth: 140 }}
              placeholder="Hint (optional)"
              aria-label="New traversal question hint"
              value={newHint}
              onChange={(e) => setNewHint(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addQuestion();
                }
              }}
            />
            <Button size="small" onClick={addQuestion}>
              + Add
            </Button>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="note-skeleton-input">Offline recall skeleton (optional)</label>
          <textarea
            id="note-skeleton-input"
            className="textarea"
            value={recallSkeleton}
            onChange={(e) => setRecallSkeleton(e.target.value)}
            placeholder="2–3 short bullets to check offline before opening Google Sites"
          />
        </div>

        {error && <p className="helper" style={{ color: 'var(--vermilion)' }}>{error}</p>}

        <div className="dialog-foot">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
