import React, { useEffect, useRef, useState } from 'react';
import type { Subject, Topic } from '../types/models';
import { shortSubjectName } from '../domain/subjects';
import { Dialog } from './ui/Dialog';
import { Button } from './ui/Button';
import { Chip } from './ui/Chip';

interface TopicFormDialogProps {
  subjects: Subject[];
  initialTopic?: Topic | null;
  defaultSubjectId?: string;
  onSave: (values: { id?: string; name: string; subjectId: string }) => Promise<void>;
  onClose: () => void;
}

export function TopicFormDialog({
  subjects,
  initialTopic,
  defaultSubjectId,
  onSave,
  onClose,
}: TopicFormDialogProps) {
  const [name, setName] = useState(initialTopic?.name ?? '');
  const [subjectId, setSubjectId] = useState(
    initialTopic?.subjectId || defaultSubjectId || subjects[0]?.id || '',
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a topic name.');
      nameRef.current?.focus();
      return;
    }
    if (!subjectId) {
      setError('Choose a subject.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({ id: initialTopic?.id, name: trimmed, subjectId });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save topic.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog title={initialTopic ? 'Edit topic' : 'Add topic'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="panel" style={{ border: 0, padding: 0 }}>
        <div className="form-group">
          <label htmlFor="topic-name-input">Topic name</label>
          <input
            ref={nameRef}
            id="topic-name-input"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Cache mapping"
          />
        </div>

        <fieldset className="form-group" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="form-label">Subject</legend>
          <div className="chip-row subject-chip-row">
            {subjects.map((subject) => (
              <Chip
                key={subject.id}
                selected={subjectId === subject.id}
                onClick={() => setSubjectId(subject.id)}
                title={subject.name}
              >
                {shortSubjectName(subject.name)}
              </Chip>
            ))}
          </div>
        </fieldset>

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
