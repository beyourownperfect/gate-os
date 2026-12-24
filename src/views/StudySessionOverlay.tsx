import { useEffect, useRef, useState } from 'react';
import type {
  AppData,
  Asset,
  Confidence,
  MistakeCause,
  NoteRevisionOutcome,
  QueueItem,
} from '../types/models';
import { MISTAKE_CAUSES } from '../types/models';
import { shortSubjectName } from '../domain/subjects';
import {
  formatDuration,
  getNoteRevisionStats,
  isCorrect,
  questionDisplayLabel,
  safeUrl,
} from '../domain/study';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';

function SessionImage({ asset }: { asset: Asset }) {
  const url = useObjectUrl(asset.blob);
  if (!url) return null;
  return <img src={url} alt={asset.name || 'Question screenshot'} />;
}

export interface SessionResult {
  itemsDone: number;
  mistakesCleared: number;
  topicsImproved: number;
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
  }) => Promise<{ clearedMistake: boolean; mistakeId?: string; topicId: string | null; reason: string }>;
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
    seconds: number;
  }) => Promise<void>;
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
  onExit,
}: StudySessionOverlayProps) {
  const [index, setIndex] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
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

  // Summary + break timer state
  const [itemsDone, setItemsDone] = useState(0);
  const [mistakesCleared, setMistakesCleared] = useState(0);
  const [topicsImproved, setTopicsImproved] = useState<Set<string>>(new Set());
  const [breakRemaining, setBreakRemaining] = useState<number | null>(null);

  const currentItem = queue[index];
  const isFinished = !currentItem;

  useEffect(() => {
    if (isFinished) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isFinished]);

  useEffect(() => {
    if (breakRemaining === null || breakRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setBreakRemaining((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [breakRemaining]);

  const resetItemState = () => {
    setPickedAnswer('');
    setAwaitingSelfMark(false);
    setConfidence('Solid');
    setFeedback(null);
    setNextTimeText('');
    setCardRevealed(false);
    setNoteOpened(false);
    itemStartedAt.current = Date.now();
  };

  const advance = () => {
    resetItemState();
    setIndex((prev) => prev + 1);
  };

  const secondsOnItem = () => Math.max(1, Math.round((Date.now() - itemStartedAt.current) / 1000));

  const progressPct = queue.length ? Math.round((Math.min(index, queue.length) / queue.length) * 100) : 100;

  if (isFinished) {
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

          <div className="session-actions">
            {breakRemaining === null ? (
              <Button variant="primary" onClick={() => setBreakRemaining(300)}>
                Start 5 min break
              </Button>
            ) : (
              <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '1.1rem' }}>
                {breakRemaining > 0
                  ? `Break: ${formatDuration(breakRemaining)}`
                  : 'Break finished!'}
              </span>
            )}
            <Button onClick={onExit}>Done</Button>
          </div>
        </article>
      </div>
    );
  }

  // Concept-note revision item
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

    const finishNote = async (outcome: NoteRevisionOutcome) => {
      await onRecordNoteRevision({
        sessionId,
        noteId: note.id,
        outcome,
        seconds: secondsOnItem(),
      });
      setItemsDone((prev) => prev + 1);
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
            <span>{formatDuration(elapsedSeconds)}</span>
          </div>
          <Button size="small" onClick={onExit}>
            Exit
          </Button>
        </div>

        <div className="session-progress-wrap">
          <div className="progress">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        <article className="box session-card">
          <p className="helper" style={{ color: 'var(--teal)', fontWeight: 700 }}>
            Concept note · {shortSubjectName(subject?.name)} · {topic?.name || 'No topic'}
          </p>
          <h2>{note.title}</h2>
          <p className="helper">
            {stats.completeCount} complete revision{stats.completeCount === 1 ? '' : 's'} ·{' '}
            {stats.incompleteCount} incomplete start{stats.incompleteCount === 1 ? '' : 's'}
          </p>

          {href && (
            <div>
              <a
                className="btn btn-primary"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setNoteOpened(true)}
              >
                Open Google Sites note ↗
              </a>
            </div>
          )}

          <p className="helper">
            {noteOpened || !href
              ? 'When you return, record whether you finished revising this note.'
              : 'Opening the link does not mark this revision complete.'}
          </p>

          <div className="note-revision-actions">
            <Button onClick={() => void finishNote('incomplete')}>Left incomplete</Button>
            <Button variant="primary" onClick={() => void finishNote('complete')}>
              Complete revision done
            </Button>
          </div>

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
            <span>{formatDuration(elapsedSeconds)}</span>
          </div>
          <Button size="small" onClick={onExit}>
            Exit
          </Button>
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
          <span>{formatDuration(elapsedSeconds)}</span>
        </div>
        <Button size="small" onClick={onExit}>
          Exit
        </Button>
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
              <span className="form-label">Confidence</span>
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
