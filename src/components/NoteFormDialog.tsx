import React, { useEffect, useRef, useState } from 'react';
import type { Note } from '../types/models';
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
  }) => Promise<void>;
  onClose: () => void;
}

export function NoteFormDialog({ initialNote, onSave, onClose }: NoteFormDialogProps) {
  const [title, setTitle] = useState(initialNote?.title ?? '');
  const [url, setUrl] = useState(initialNote?.url ?? '');
  const [keyTrap, setKeyTrap] = useState(initialNote?.keyTrap ?? '');
  const [recallSkeleton, setRecallSkeleton] = useState(initialNote?.recallSkeleton ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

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
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save note.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog title={initialNote ? 'Edit note' : 'Add note'} onClose={onClose}>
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
