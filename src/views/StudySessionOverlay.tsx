import { useEffect, useRef, useState } from 'react';
import type {
  AppData,
  Asset,
  Confidence,
  MistakeCause,
  NoteRetention,
  NoteRevisionOutcome,
  QueueItem,
  RecallQuestion,
} from '../types/models';
import { MISTAKE_CAUSES } from '../types/models';
import { shortSubjectName } from '../domain/subjects';
import {
  getNoteRevisionStats,
  getTomorrowPreview,
  isCorrect,
  openNoteSideWindow,
  questionDisplayLabel,
  safeUrl,
  todayKey,
} from '../domain/study';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';

function SessionImage({ asset }: { asset: Asset }) {
  const url = useObjectUrl(asset.blob);
  if (!url) return null;
  return <img src={url} alt={asset.name || 'Question screenshot'} />;
}

interface StudySessionOverlayProps {
  sessionId: string;
  queue: QueueItem[];
  data: AppData;
  onRecordQuestionAttempt: (args: {
    sessionId: string;
    questionId: string;
    mistakeId?: string;
    answer: string | string[];
    correct: boolean;
    selfMarked: boolean;
    confidence: Confidence;
    seconds: number;
    cause?: MistakeCause;
  }) => Promise<{
    clearedMistake: boolean;
    mistakeId?: string;
    topicId: string | null;
    reason: string;
    changeLabel?: string;
  }>;
  onUpdateMistakeAfterMiss: (args: {
    questionId: string;
    mistakeId?: string;
    cause?: MistakeCause;
    nextTimeText?: string;
  }) => Promise<void>;
  onRecordCardReview: (args: {
    sessionId: string;
    cardId: string;
    score: 'Again' | 'Hard' | 'Good';
    seconds: number;
  }) => Promise<void>;
  onRecordNoteRevision: (args: {
    sessionId: string;
    noteId: string;
    outcome: NoteRevisionOutcome;
    retention?: NoteRetention;
    seconds: number;
  }) => Promise<void>;
  onUpdateNoteQuestions: (noteId: string, recallQuestions: RecallQuestion[]) => Promise<void>;
  onDoOneMore?: () => void;
  hasMoreWaiting?: boolean;
  onExit: () => void;
}

export function StudySessionOverlay({
  sessionId,
  queue,
  data,
  onRecordQuestionAttempt,
  onUpdateMistakeAfterMiss,
  onRecordCardReview,
  onRecordNoteRevision,
  onUpdateNoteQuestions,
  onDoOneMore,
  hasMoreWaiting = false,
  onExit,
}: StudySessionOverlayProps) {
  const [index, setIndex] = useState(0);
  const itemStartedAt = useRef<number>(Date.now());

  // Question item state
  const [pickedAnswer, setPickedAnswer] = useState<string | string[]>('');
  const [awaitingSelfMark, setAwaitingSelfMark] = useState(false);
  const [confidence, setConfidence] = useState<Confidence>('Solid');
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    reason: string;
    mistakeId?: string;
    cause?: MistakeCause;
  } | null>(null);
  const [nextTimeText, setNextTimeText] = useState('');

  // Card item state
  const [cardRevealed, setCardRevealed] = useState(false);

  // Note revision state
  const [noteOpened, setNoteOpened] = useState(false);
  const [skeletonRevealed, setSkeletonRevealed] = useState(false);
  const [traversalIndex, setTraversalIndex] = useState(0);
  const [traversalHintOpen, setTraversalHintOpen] = useState(false);
  const [traversalComplete, setTraversalComplete] = useState(false);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [editHint, setEditHint] = useState('');
  const [addingNode, setAddingNode] = useState(false);
  const [newNodePrompt, setNewNodePrompt] = useState('');
  const [newNodeHint, setNewNodeHint] = useState('');

  // Summary state
  const [itemsDone, setItemsDone] = useState(0);
  const [mistakesCleared, setMistakesCleared] = useState(0);
  const [topicsImproved, setTopicsImproved] = useState<Set<string>>(new Set());
  const [changes, setChanges] = useState<string[]>([]);

  const currentItem = queue[index];
  const isFinished = !currentItem;

  const resetItemState = () => {
    setPickedAnswer('');
    setAwaitingSelfMark(false);
    setConfidence('Solid');
    setFeedback(null);
    setNextTimeText('');
    setCardRevealed(false);
    setNoteOpened(false);
    setSkeletonRevealed(false);
    setTraversalIndex(0);
    setTraversalHintOpen(false);
    setTraversalComplete(false);
    setEditingNodeId(null);
    setAddingNode(false);
    setNewNodePrompt('');
    setNewNodeHint('');
    itemStartedAt.current = Date.now();
  };

  const advance = () => {
    resetItemState();
    setIndex((prev) => prev + 1);
  };

  const goBack = () => {
    if (index <= 0) return;
    resetItemState();
    setIndex((prev) => prev - 1);
  };

  const secondsOnItem = () => Math.max(1, Math.round((Date.now() - itemStartedAt.current) / 1000));

  const progressPct = queue.length
    ? Math.round((Math.min(index, queue.length) / queue.length) * 100)
    : 100;

  // Keyboard shortcuts for fast tactile question sessions
  useEffect(() => {
    if (!currentItem || (currentItem.kind !== 'question' && currentItem.kind !== 'mistake')) {
      return;
    }
    const question = data.questions.find((q) => q.id === currentItem.questionId);
    if (!question) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const key = event.key.toUpperCase();
      if (!feedback && !awaitingSelfMark && question.type !== 'NAT') {
        const optionMap: Record<string, string> = {
          A: 'A',
          B: 'B',
          C: 'C',
          D: 'D',
          '1': 'A',
          '2': 'B',
          '3': 'C',
          '4': 'D',
        };
        const letter = optionMap[key];
        if (letter) {
          event.preventDefault();
          if (question.type === 'MSQ') {
            setPickedAnswer((prev) => {
              const set = new Set(Array.isArray(prev) ? prev : []);
              if (set.has(letter)) set.delete(letter);
              else set.add(letter);
              return [...set].sort();
            });
          } else {
            setPickedAnswer(letter);
          }
          return;
        }
        if (key === 'G') {
          event.preventDefault();
          setConfidence('Guess');
        } else if (key === 'S') {
          event.preventDefault();
          setConfidence('Shaky');
        } else if (key === 'D') {
          event.preventDefault();
          setConfidence('Solid');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentItem, data.questions, feedback, awaitingSelfMark]);

  if (isFinished) {
    const tomorrow = getTomorrowPreview({
      questions: data.questions,
      notes: data.notes,
      noteRevisions: data.noteRevisions,
      mistakes: data.mistakes,
      cards: data.cards,
      subjects: data.subjects,
      today: todayKey(),
    });
    const tomorrowSubjects = tomorrow.subjectIds
      .map((id) => shortSubjectName(data.subjects.find((s) => s.id === id)?.name))
      .filter(Boolean)
      .slice(0, 3);

    return (
      <div className="session-overlay" role="dialog" aria-modal="true" aria-label="Session complete">
        <div className="session-progress-wrap">
          <div className="progress">
            <div className="progress-fill" style={{ width: '100%' }} />
          </div>
        </div>

        <article className="box session-card" style={{ marginTop: '6vh' }}>
          <h1>Session complete</h1>
          <div className="summary-stats">
            <div className="summary-stat">
              <b>{itemsDone}</b>
              <span>Items completed</span>
            </div>
            <div className="summary-stat">
              <b>{mistakesCleared}</b>
              <span>Mistakes cleared</span>
            </div>
            <div className="summary-stat">
              <b>{topicsImproved.size}</b>
              <span>Topics improved</span>
            </div>
          </div>

          {changes.length > 0 && (
            <div className="receipt-list" aria-label="What changed">
              <b style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>Change receipt</b>
              {changes.map((entry, idx) => (
                <span key={`${entry}-${idx}`} className="receipt-item">
                  • {entry}
                </span>
              ))}
            </div>
          )}

          {tomorrow.count > 0 && (
            <p className="tomorrow-hook">
              Tomorrow: {tomorrow.count} item{tomorrow.count === 1 ? '' : 's'} waiting
              {tomorrowSubjects.length ? ` (${tomorrowSubjects.join(', ')})` : ''}
            </p>
          )}

          <div className="session-actions">
            {hasMoreWaiting && onDoOneMore ? (
              <Button variant="primary" onClick={onDoOneMore}>
                Do 1 more →
              </Button>
            ) : null}
            <Button variant={hasMoreWaiting && onDoOneMore ? 'secondary' : 'primary'} onClick={onExit}>
              Done
            </Button>
          </div>
        </article>
      </div>
    );
  }

  // Concept-note revision item (retrieve-first + teach-back retention)
  if (currentItem.kind === 'note' && currentItem.noteId) {
    const note = data.notes.find((n) => n.id === currentItem.noteId);
    if (!note) {
      advance();
      return null;
    }
    const topic = data.topics.find((t) => t.id === note.topicId);
    const subject = topic ? data.subjects.find((s) => s.id === topic.subjectId) : undefined;
    const href = safeUrl(note.url);
    const stats = getNoteRevisionStats(note.id, data.noteRevisions);
    const traversalNodes = note.recallQuestions ?? [];
    const safeTraversalIdx = traversalNodes.length
      ? Math.min(traversalIndex, traversalNodes.length - 1)
      : 0;
    const needsTraversal = traversalNodes.length > 0 && !traversalComplete;
    const currentNode = traversalNodes[safeTraversalIdx];

    const handleAddNode = async () => {
      const prompt = newNodePrompt.trim();
      if (!prompt) return;
      const next: RecallQuestion[] = [
        ...traversalNodes,
        { id: crypto.randomUUID(), prompt, hint: newNodeHint.trim() || undefined },
      ];
      await onUpdateNoteQuestions(note.id, next);
      setNewNodePrompt('');
      setNewNodeHint('');
      setAddingNode(false);
    };

    const handleSaveEditNode = async () => {
      if (!editingNodeId) return;
      const prompt = editPrompt.trim();
      if (!prompt) return;
      const next = traversalNodes.map((n) =>
        n.id === editingNodeId
          ? { ...n, prompt, hint: editHint.trim() || undefined }
          : n,
      );
      await onUpdateNoteQuestions(note.id, next);
      setEditingNodeId(null);
    };

    const handleDeleteNode = async (id: string) => {
      const next = traversalNodes.filter((n) => n.id !== id);
      await onUpdateNoteQuestions(note.id, next);
      setEditingNodeId(null);
      setTraversalHintOpen(false);
      if (next.length === 0) {
        setTraversalIndex(0);
        setTraversalComplete(true);
      } else if (safeTraversalIdx >= next.length) {
        setTraversalIndex(next.length - 1);
      }
    };

    const addNodeEditor = addingNode ? (
      <div className="traversal-row" style={{ flexWrap: 'wrap' }}>
        <input
          className="field"
          style={{ flex: 2, minWidth: 160, minHeight: 36, padding: '4px 8px' }}
          placeholder="New traversal question"
          aria-label="New traversal question"
          value={newNodePrompt}
          onChange={(e) => setNewNodePrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleAddNode();
            }
          }}
        />
        <input
          className="field"
          style={{ flex: 1, minWidth: 120, minHeight: 36, padding: '4px 8px' }}
          placeholder="Hint (opt)"
          aria-label="New traversal hint"
          value={newNodeHint}
          onChange={(e) => setNewNodeHint(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleAddNode();
            }
          }}
        />
        <Button size="small" variant="primary" onClick={() => void handleAddNode()}>
          Save
        </Button>
        <Button size="small" onClick={() => setAddingNode(false)}>
          Cancel
        </Button>
      </div>
    ) : (
      <div>
        <button
          type="button"
          className="text-link"
          onClick={() => setAddingNode(true)}
        >
          + Add traversal question
        </button>
      </div>
    );

    const finishNote = async (outcome: NoteRevisionOutcome, retention?: NoteRetention) => {
      await onRecordNoteRevision({
        sessionId,
        noteId: note.id,
        outcome,
        retention,
        seconds: secondsOnItem(),
      });
      setItemsDone((prev) => prev + 1);
      const outcomeLabel =
        outcome === 'incomplete'
          ? 'Incomplete (1d)'
          : retention === 'teach'
            ? 'Teach-ready'
            : retention === 'fuzzy'
              ? 'Fuzzy (1d)'
              : 'Partial (3d)';
      setChanges((prev) => [...prev, `Note: ${note.title} → ${outcomeLabel}`]);
      if (outcome === 'complete' && note.topicId) {
        setTopicsImproved((prev) => new Set(prev).add(note.topicId!));
      }
      advance();
    };

    return (
      <div className="session-overlay" role="dialog" aria-modal="true" aria-label="Concept note revision">
        <div className="session-topbar">
          <div className="session-meta">
            <span>
              {index + 1} / {queue.length}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {index > 0 && (
              <Button size="small" onClick={goBack}>
                ← Prev
              </Button>
            )}
            <Button size="small" onClick={onExit}>
              Exit
            </Button>
          </div>
        </div>

        <div className="session-progress-wrap">
          <div className="progress">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <article className="box session-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="helper" style={{ color: 'var(--teal)', fontWeight: 700 }}>
              Concept note · {shortSubjectName(subject?.name)} · {topic?.name || 'No topic'}
            </span>
            <span className={`status-badge ${stats.statusClass}`}>{stats.status}</span>
          </div>

          <h2>{note.title}</h2>

          {needsTraversal && currentNode ? (
            <div className="traversal-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="helper" style={{ color: 'var(--teal)', fontWeight: 700 }}>
                  Traversal node {safeTraversalIdx + 1} / {traversalNodes.length}
                </span>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      setEditingNodeId(currentNode.id);
                      setEditPrompt(currentNode.prompt);
                      setEditHint(currentNode.hint ?? '');
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-link"
                    style={{ color: 'var(--vermilion)' }}
                    onClick={() => void handleDeleteNode(currentNode.id)}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => setTraversalComplete(true)}
                  >
                    Skip to note
                  </button>
                </div>
              </div>
              <div className="progress">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.round(((safeTraversalIdx + 1) / traversalNodes.length) * 100)}%`,
                  }}
                />
              </div>

              {editingNodeId === currentNode.id ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  <input
                    className="field"
                    aria-label="Edit traversal question"
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                  />
                  <input
                    className="field"
                    placeholder="Hint (optional)"
                    aria-label="Edit traversal hint"
                    value={editHint}
                    onChange={(e) => setEditHint(e.target.value)}
                  />
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Button size="small" variant="primary" onClick={() => void handleSaveEditNode()}>
                      Save
                    </Button>
                    <Button size="small" onClick={() => setEditingNodeId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="traversal-prompt">{currentNode.prompt}</p>
                  {currentNode.hint && (
                    <div>
                      {!traversalHintOpen ? (
                        <button
                          type="button"
                          className="text-link"
                          onClick={() => setTraversalHintOpen(true)}
                        >
                          Show hint
                        </button>
                      ) : (
                        <p className="helper" style={{ color: 'var(--ink)' }}>
                          Hint: {currentNode.hint}
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="session-actions">
                <Button
                  size="small"
                  disabled={safeTraversalIdx === 0}
                  onClick={() => {
                    setTraversalHintOpen(false);
                    setEditingNodeId(null);
                    setTraversalIndex((prev) => Math.max(0, prev - 1));
                  }}
                >
                  ← Prev node
                </Button>
                <Button
                  variant="primary"
                  size="small"
                  onClick={() => {
                    setTraversalHintOpen(false);
                    setEditingNodeId(null);
                    if (safeTraversalIdx + 1 >= traversalNodes.length) {
                      setTraversalComplete(true);
                    } else {
                      setTraversalIndex((prev) => prev + 1);
                    }
                  }}
                >
                  {safeTraversalIdx + 1 >= traversalNodes.length ? 'Finish traversal →' : 'Next node →'}
                </Button>
              </div>

              {addNodeEditor}
            </div>
          ) : (
            <>
              <div className="cue-box">
                <b style={{ fontSize: '0.88rem' }}>Retrieve first (before opening the note)</b>
                <span className="helper" style={{ color: 'var(--ink)' }}>
                  {note.keyTrap
                    ? `Key contrast / trap: ${note.keyTrap}`
                    : 'Picture the main idea, how it connects to neighboring topics, and one GATE trap.'}
                </span>
                {note.recallSkeleton && (
                  <div>
                    {!skeletonRevealed ? (
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => setSkeletonRevealed(true)}
                      >
                        Reveal offline skeleton
                      </button>
                    ) : (
                      <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap', fontSize: '0.88rem' }}>
                        {note.recallSkeleton}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <p className="helper">
                {stats.completeCount} complete · {stats.incompleteCount} incomplete
              </p>

              {addNodeEditor}

              {href && (
                <div>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setNoteOpened(true);
                      openNoteSideWindow(href);
                    }}
                  >
                    Open Google Sites side-by-side ↗
                  </Button>
                </div>
              )}

              <p className="helper">
                {noteOpened || !href
                  ? 'Could you explain this concept clearly to someone else?'
                  : 'Opening the note never marks it complete.'}
              </p>

              <div className="note-revision-actions">
                <Button onClick={() => void finishNote('incomplete')}>Left incomplete</Button>
                <Button onClick={() => void finishNote('complete', 'fuzzy')}>Fuzzy (1d)</Button>
                <Button onClick={() => void finishNote('complete', 'partial')}>Partial (3d)</Button>
                <Button variant="primary" onClick={() => void finishNote('complete', 'teach')}>
                  Can teach it
                </Button>
              </div>
            </>
          )}

          <div className="session-actions">
            <Button size="small" onClick={advance}>
              Skip
            </Button>
          </div>
        </article>
      </div>
    );
  }

  // Recall card item
  if (currentItem.kind === 'card' && currentItem.cardId) {
    const card = data.cards.find((c) => c.id === currentItem.cardId);
    if (!card) {
      advance();
      return null;
    }

    const scoreCard = async (score: 'Again' | 'Hard' | 'Good') => {
      await onRecordCardReview({
        sessionId,
        cardId: card.id,
        score,
        seconds: secondsOnItem(),
      });
      setItemsDone((prev) => prev + 1);
      if (score !== 'Again' && card.topicId) {
        setTopicsImproved((prev) => new Set(prev).add(card.topicId!));
      }
      advance();
    };

    return (
      <div className="session-overlay" role="dialog" aria-modal="true" aria-label="Recall card">
        <div className="session-topbar">
          <div className="session-meta">
            <span>
              {index + 1} / {queue.length}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {index > 0 && (
              <Button size="small" onClick={goBack}>
                ← Prev
              </Button>
            )}
            <Button size="small" onClick={onExit}>
              Exit
            </Button>
          </div>
        </div>

        <div className="session-progress-wrap">
          <div className="progress">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <article className="box session-card">
          <p className="helper" style={{ color: 'var(--teal)', fontWeight: 700 }}>
            Recall card
          </p>
          <h2>{card.front}</h2>

          {!cardRevealed ? (
            <div>
              <Button variant="primary" onClick={() => setCardRevealed(true)}>
                Reveal
              </Button>
            </div>
          ) : (
            <>
              <div className="feedback-box right">
                <b>{card.back}</b>
              </div>
              <div className="chip-row">
                <Button onClick={() => void scoreCard('Again')}>Again (1d)</Button>
                <Button onClick={() => void scoreCard('Hard')}>Shaky (3d)</Button>
                <Button variant="primary" onClick={() => void scoreCard('Good')}>
                  Solid
                </Button>
              </div>
            </>
          )}

          <div className="session-actions">
            <Button size="small" onClick={advance}>
              Skip
            </Button>
          </div>
        </article>
      </div>
    );
  }

  // Question / Mistake retry item
  const question = data.questions.find((q) => q.id === currentItem.questionId);
  if (!question) {
    advance();
    return null;
  }
  const subject = data.subjects.find((s) => s.id === question.subjectId);
  const topic = data.topics.find((t) => t.id === question.topicId);
  const images = data.assets.filter(
    (a) => a.questionId === question.id && a.mimeType.startsWith('image/'),
  );
  const hasAnswer =
    question.type === 'MSQ'
      ? Array.isArray(pickedAnswer) && pickedAnswer.length > 0
      : Boolean(String(pickedAnswer).trim());

  const handleToggleMsq = (letter: string) => {
    const current = new Set(Array.isArray(pickedAnswer) ? pickedAnswer : []);
    if (current.has(letter)) {
      current.delete(letter);
    } else {
      current.add(letter);
    }
    setPickedAnswer([...current].sort());
  };

  const commitAttempt = async (
    correct: boolean,
    selfMarked: boolean,
    chosenConfidence: Confidence,
    chosenCause?: MistakeCause,
  ) => {
    const result = await onRecordQuestionAttempt({
      sessionId,
      questionId: question.id,
      mistakeId: currentItem.kind === 'mistake' ? currentItem.id : undefined,
      answer: pickedAnswer || (selfMarked ? 'Self-marked' : ''),
      correct,
      selfMarked,
      confidence: correct ? chosenConfidence : 'Guess',
      seconds: secondsOnItem(),
      cause: chosenCause,
    });
    setItemsDone((prev) => prev + 1);
    if (result.changeLabel) {
      setChanges((prev) => [...prev, result.changeLabel!]);
    }
    if (result.clearedMistake) {
      setMistakesCleared((prev) => prev + 1);
    }
    if (correct && result.topicId) {
      setTopicsImproved((prev) => new Set(prev).add(result.topicId!));
    }
    setFeedback({
      correct,
      reason: result.reason,
      mistakeId: result.mistakeId,
      cause: chosenCause,
    });
    setAwaitingSelfMark(false);
  };

  const handleCheck = () => {
    const matched = isCorrect(question.type, pickedAnswer, question.correctAnswer);
    if (matched === null) {
      setAwaitingSelfMark(true);
      return;
    }
    void commitAttempt(matched, false, confidence);
  };

  const handleNextAfterFeedback = async () => {
    if (feedback && !feedback.correct && (nextTimeText.trim() || feedback.cause)) {
      await onUpdateMistakeAfterMiss({
        questionId: question.id,
        mistakeId: feedback.mistakeId,
        cause: feedback.cause,
        nextTimeText: nextTimeText.trim() || undefined,
      });
    }
    advance();
  };

  return (
    <div className="session-overlay" role="dialog" aria-modal="true" aria-label="Study session">
      <div className="session-topbar">
        <div className="session-meta">
          <span>
            {index + 1} / {queue.length}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {index > 0 && (
            <Button size="small" onClick={goBack}>
              ← Prev
            </Button>
          )}
          <Button size="small" onClick={onExit}>
            Exit
          </Button>
        </div>
      </div>

      <div className="session-progress-wrap">
        <div className="progress">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <article className="box session-card">
        <p className="helper" style={{ color: 'var(--teal)', fontWeight: 700 }}>
          {currentItem.kind === 'mistake' ? 'Mistake retry' : question.type} ·{' '}
          {shortSubjectName(subject?.name)} · {topic?.name || 'No topic'}
        </p>
        <h2>{questionDisplayLabel(question)}</h2>

        {images.map((asset) => (
          <SessionImage key={asset.id} asset={asset} />
        ))}

        {question.statement && (
          <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{question.statement}</p>
        )}

        {!feedback && (
          <>
            {question.type === 'NAT' ? (
              <input
                className="field"
                aria-label="Your numeric answer"
                placeholder="Enter your numeric answer"
                value={typeof pickedAnswer === 'string' ? pickedAnswer : ''}
                onChange={(e) => setPickedAnswer(e.target.value)}
              />
            ) : (
              <div className="chip-row" role="group" aria-label="Choose answer">
                {['A', 'B', 'C', 'D'].map((letter, idx) => {
                  const selected =
                    question.type === 'MSQ'
                      ? Array.isArray(pickedAnswer) && pickedAnswer.includes(letter)
                      : pickedAnswer === letter;
                  const optText = question.options?.[idx];
                  return (
                    <Chip
                      key={letter}
                      selected={selected}
                      onClick={() =>
                        question.type === 'MSQ'
                          ? handleToggleMsq(letter)
                          : setPickedAnswer(letter)
                      }
                    >
                      {optText ? `${letter}. ${optText}` : letter}
                    </Chip>
                  );
                })}
              </div>
            )}

            <div className="form-group">
              <span className="form-label">
                Confidence <small className="muted">(keys: G / S / D)</small>
              </span>
              <div className="chip-row">
                {(['Guess', 'Shaky', 'Solid'] as Confidence[]).map((level) => (
                  <Chip
                    key={level}
                    selected={confidence === level}
                    onClick={() => setConfidence(level)}
                  >
                    {level}
                  </Chip>
                ))}
              </div>
            </div>

            {awaitingSelfMark ? (
              <div className="feedback-box">
                <p style={{ margin: 0, fontWeight: 700 }}>
                  No answer key stored — how did you do?
                </p>
                <div className="chip-row">
                  <Button onClick={() => void commitAttempt(false, true, 'Guess')}>
                    Mark wrong
                  </Button>
                  <Button variant="primary" onClick={() => void commitAttempt(true, true, confidence)}>
                    Mark correct
                  </Button>
                </div>
              </div>
            ) : (
              <div className="session-actions">
                <Button size="small" onClick={advance}>
                  Skip
                </Button>
                <Button
                  variant="primary"
                  disabled={question.correctAnswer ? !hasAnswer : false}
                  onClick={handleCheck}
                >
                  Check answer
                </Button>
              </div>
            )}
          </>
        )}

        {feedback && (
          <div className={`feedback-box ${feedback.correct ? 'right' : 'wrong'}`}>
            <b>{feedback.correct ? 'Correct' : 'Not quite'}</b>
            <span className="helper">{feedback.reason}</span>

            {!feedback.correct && (
              <>
                <div className="form-group">
                  <span className="form-label">Why did this miss? (one tap)</span>
                  <div className="chip-row">
                    {MISTAKE_CAUSES.map((cause) => (
                      <Chip
                        key={cause}
                        selected={feedback.cause === cause}
                        onClick={() =>
                          setFeedback((prev) => (prev ? { ...prev, cause } : prev))
                        }
                      >
                        {cause}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="next-time-input">
                    Next time I will… (optional — creates a recall card only if filled)
                  </label>
                  <input
                    id="next-time-input"
                    className="field"
                    value={nextTimeText}
                    onChange={(e) => setNextTimeText(e.target.value)}
                    placeholder="Leave blank to skip creating a card"
                  />
                </div>
              </>
            )}

            <div className="session-actions">
              <Button variant="primary" onClick={() => void handleNextAfterFeedback()}>
                Next
              </Button>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
