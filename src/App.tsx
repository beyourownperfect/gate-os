import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppData,
  Attempt,
  Confidence,
  Mistake,
  MistakeCause,
  NavView,
  Note,
  NoteRetention,
  NoteRevision,
  NoteRevisionOutcome,
  Question,
  QueueItem,
  RecallCard,
  RecallQuestion,
  Settings,
  ThemeMode,
  Topic,
} from './types/models';
import { DEFAULT_EXAM_DATE } from './types/models';
import {
  addDays,
  buildQueue,
  dayOf,
  dueDate,
  getNoteRevisionStats,
  getTopicStatus,
  isNoteDueForRevision,
  isQuestionDue,
  noteDueDate,
  questionDisplayLabel,
  shouldClearMistake,
  todayKey,
} from './domain/study';
import {
  addRecord,
  clearAllStudyData,
  createId,
  deleteAssetsByIds,
  deleteQuestionTransactional,
  deleteRecord,
  deleteTopicTransactional,
  loadAllData,
  nowIso,
  openDatabase,
  putRecord,
  saveQuestionScreenshots,
} from './data/db';
import { exportBackup, restoreBackup } from './data/backup';
import { loadSampleStudyData } from './data/seedSample';
import { Layout } from './components/Layout';
import { Toast } from './components/ui/Toast';
import { TopicFormDialog } from './components/TopicFormDialog';
import { NoteFormDialog } from './components/NoteFormDialog';
import {
  QuestionFormDialog,
  type QuestionSavePayload,
} from './components/QuestionFormDialog';
import {
  QuickCaptureBar,
  type QuickNotePayload,
  type QuickQuestionPayload,
} from './components/QuickCaptureBar';
import { TodayView, type QueueFilter } from './views/TodayView';
import { TopicsView } from './views/TopicsView';
import { TopicDetailView } from './views/TopicDetailView';
import { QuestionsView, type QuestionStatusFilter } from './views/QuestionsView';
import { QuestionDetailView } from './views/QuestionDetailView';
import { MistakesView } from './views/MistakesView';
import { SettingsView } from './views/SettingsView';
import { StudySessionOverlay } from './views/StudySessionOverlay';

const EMPTY_DATA: AppData = {
  subjects: [],
  topics: [],
  concepts: [],
  questions: [],
  attempts: [],
  notes: [],
  noteRevisions: [],
  assets: [],
  events: [],
  settings: [],
  cards: [],
  mistakes: [],
};

const PAGE_LABELS: Record<NavView, string> = {
  today: 'Today',
  topics: 'Topics',
  questions: 'Questions',
  mistakes: 'Mistakes',
  settings: 'Settings',
};

interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function App() {
  const [data, setData] = useState<AppData>(EMPTY_DATA);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Topics is the first screen on launch.
  const [view, setView] = useState<NavView>('topics');
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);

  // Filters
  const [topicSubjectFilter, setTopicSubjectFilter] = useState('');
  const [topicSearch, setTopicSearch] = useState('');
  const [questionSubjectFilter, setQuestionSubjectFilter] = useState('');
  const [questionStatusFilter, setQuestionStatusFilter] = useState<QuestionStatusFilter>('All');
  const [questionSearch, setQuestionSearch] = useState('');

  // Dialogs
  const [topicDialog, setTopicDialog] = useState<{ open: boolean; topic?: Topic | null }>({
    open: false,
  });
  const [noteDialog, setNoteDialog] = useState<{
    open: boolean;
    topic?: Topic | null;
    note?: Note | null;
  }>({ open: false });
  const [questionDialog, setQuestionDialog] = useState<{
    open: boolean;
    question?: Question | null;
    defaultSubjectId?: string;
    defaultTopicId?: string | null;
  }>({ open: false });

  // Active study session
  const [activeSession, setActiveSession] = useState<{
    id: string;
    queue: QueueItem[];
  } | null>(null);

  // Global Quick Capture paste queue
  const [pastedQuickFiles, setPastedQuickFiles] = useState<File[]>([]);
  const [pastedQuickUrl, setPastedQuickUrl] = useState<{ url: string; title?: string } | null>(null);
  const clearPastedQuickFiles = useCallback(() => setPastedQuickFiles([]), []);
  const clearPastedQuickUrl = useCallback(() => setPastedQuickUrl(null), []);

  // Read Android PWA GET share_target query parameters once on launch.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sharedUrl = params.get('share_url') || params.get('share_text') || '';
    const sharedTitle = params.get('share_title') || '';
    const match = sharedUrl.match(/https?:\/\/\S+/i);
    if (match) {
      setPastedQuickUrl({ url: match[0], title: sharedTitle || undefined });
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const showToast = useCallback(
    (message: string, opts?: { actionLabel?: string; onAction?: () => void; duration?: number }) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        message,
        actionLabel: opts?.actionLabel,
        onAction: opts?.onAction,
      });
      toastTimerRef.current = window.setTimeout(
        () => {
          setToast(null);
          toastTimerRef.current = null;
        },
        opts?.duration ?? (opts?.onAction ? 6000 : 2500),
      );
    },
    [],
  );

  const refresh = useCallback(async () => {
    try {
      const next = await loadAllData();
      setData(next);
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not read local study database.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await openDatabase();
        const loaded = await loadAllData();
        if (active) {
          setData(loaded);
          setReady(true);
        }
      } catch (err) {
        if (active) {
          setStorageError(
            err instanceof Error ? err.message : 'Could not open IndexedDB in this browser.',
          );
          setReady(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const getMainSettings = useCallback((): Settings => {
    return (
      data.settings.find((s) => s.id === 'main') ?? {
        id: 'main',
        examDate: DEFAULT_EXAM_DATE,
        sessionMinutes: 25,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }
    );
  }, [data.settings]);

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      try {
        const current = getMainSettings();
        await putRecord('settings', { ...current, ...patch, id: 'main' });
        await refresh();
      } catch (err) {
        setStorageError(err instanceof Error ? err.message : 'Could not save settings.');
      }
    },
    [getMainSettings, refresh],
  );

  // Sync light/dark theme attribute with settings & OS preference.
  const themePref: ThemeMode = getMainSettings().theme || 'system';
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const isDark = themePref === 'dark' || (themePref === 'system' && systemDark);
  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  }, [isDark]);

  const handleNavigate = (nextView: NavView) => {
    setView(nextView);
    setActiveTopicId(null);
    setActiveQuestionId(null);
  };

  // --- Topics CRUD ---
  const handleSaveTopic = async (values: { id?: string; name: string; subjectId: string }) => {
    if (values.id) {
      const existing = data.topics.find((t) => t.id === values.id);
      if (existing) {
        await putRecord('topics', { ...existing, name: values.name, subjectId: values.subjectId });
        showToast('Topic updated');
      }
    } else {
      await addRecord('topics', {
        name: values.name,
        subjectId: values.subjectId,
        order: data.topics.length,
      });
      showToast('Topic added');
    }
    await refresh();
  };

  const handleDeleteTopic = async (topic: Topic) => {
    const qCount = data.questions.filter((q) => q.topicId === topic.id).length;
    const ok = window.confirm(
      `Delete “${topic.name}”? ${qCount} linked question(s) and their notes will be kept and detached from this topic.`,
    );
    if (!ok) return;
    try {
      await deleteTopicTransactional(topic.id);
      if (activeTopicId === topic.id) setActiveTopicId(null);
      await refresh();
      showToast('Topic deleted');
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not delete topic.');
    }
  };

  // --- Notes & Concept-note revision outcomes ---
  const handleSaveNote = async (values: {
    id?: string;
    title: string;
    url: string;
    keyTrap: string;
    recallSkeleton: string;
    recallQuestions: RecallQuestion[];
  }) => {
    if (values.id) {
      const existing = data.notes.find((n) => n.id === values.id);
      if (existing) {
        await putRecord('notes', {
          ...existing,
          title: values.title,
          url: values.url || undefined,
          keyTrap: values.keyTrap || undefined,
          recallSkeleton: values.recallSkeleton || undefined,
          recallQuestions: values.recallQuestions.length ? values.recallQuestions : undefined,
        });
        showToast('Note updated');
      }
    } else if (noteDialog.topic) {
      const topic = noteDialog.topic;
      let concept = data.concepts.find((c) => c.topicId === topic.id);
      if (!concept) {
        concept = await addRecord('concepts', {
          name: topic.name,
          subjectId: topic.subjectId,
          topicId: topic.id,
        });
      }
      await addRecord('notes', {
        conceptId: concept.id,
        topicId: topic.id,
        title: values.title,
        url: values.url || undefined,
        keyTrap: values.keyTrap || undefined,
        recallSkeleton: values.recallSkeleton || undefined,
        recallQuestions: values.recallQuestions.length ? values.recallQuestions : undefined,
        sourceTool: values.url ? 'Google Sites' : 'Saved note',
      });
      showToast('Note added');
    }
    await refresh();
  };

  const handleDeleteNote = async (note: Note) => {
    try {
      await deleteRecord('notes', note.id);
      await refresh();
      showToast('Note deleted', {
        actionLabel: 'Undo',
        onAction: () => {
          void (async () => {
            await putRecord('notes', note);
            await refresh();
            showToast('Note restored');
          })();
        },
      });
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not delete note.');
    }
  };

  const handleRecordNoteOutcome = async (
    note: Note,
    outcome: NoteRevisionOutcome,
    retention?: NoteRetention,
    sessionId?: string,
    seconds = 0,
  ) => {
    const reviewedAt = nowIso();
    const today = todayKey();
    const stats = getNoteRevisionStats(note.id, data.noteRevisions);
    const plan = noteDueDate(
      stats.stage,
      outcome,
      retention,
      today,
      getMainSettings().examDate,
    );
    const savedRevision = await addRecord('noteRevisions', {
      noteId: note.id,
      conceptId: note.conceptId,
      topicId: note.topicId ?? null,
      outcome,
      retention,
      stage: plan.stage,
      nextReviewAt: plan.nextReviewAt,
      reviewedAt,
      sessionId,
    });
    const savedEvent = await addRecord('events', {
      type: 'note',
      noteId: note.id,
      completedAt: reviewedAt,
      correct: outcome === 'complete',
      seconds,
      scheduledFor: plan.nextReviewAt,
      sessionId,
    });
    await refresh();
    showToast(plan.reason, {
      actionLabel: 'Undo',
      onAction: () => {
        void (async () => {
          await deleteRecord('noteRevisions', savedRevision.id);
          await deleteRecord('events', savedEvent.id);
          await refresh();
          showToast('Note revision undone');
        })();
      },
    });
  };

  const handleDeleteNoteRevision = async (revision: NoteRevision) => {
    try {
      await deleteRecord('noteRevisions', revision.id);
      await refresh();
      showToast('Revision removed', {
        actionLabel: 'Undo',
        onAction: () => {
          void (async () => {
            await putRecord('noteRevisions', revision);
            await refresh();
            showToast('Revision restored');
          })();
        },
      });
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not delete revision.');
    }
  };

  const handleDeleteCard = async (card: RecallCard) => {
    try {
      await deleteRecord('cards', card.id);
      await refresh();
      showToast('Card deleted', {
        actionLabel: 'Undo',
        onAction: () => {
          void (async () => {
            await putRecord('cards', card);
            await refresh();
            showToast('Card restored');
          })();
        },
      });
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not delete card.');
    }
  };

  const handleDeleteAttempt = async (attempt: Attempt) => {
    try {
      await deleteRecord('attempts', attempt.id);
      await refresh();
      showToast('Attempt deleted', {
        actionLabel: 'Undo',
        onAction: () => {
          void (async () => {
            await putRecord('attempts', attempt);
            await refresh();
            showToast('Attempt restored');
          })();
        },
      });
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not delete attempt.');
    }
  };

  const handleDeleteMistake = async (mistake: Mistake) => {
    try {
      await deleteRecord('mistakes', mistake.id);
      await refresh();
      showToast('Mistake removed', {
        actionLabel: 'Undo',
        onAction: () => {
          void (async () => {
            await putRecord('mistakes', mistake);
            await refresh();
            showToast('Mistake restored');
          })();
        },
      });
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not remove mistake.');
    }
  };

  // --- Questions CRUD ---
  const handleSaveQuestion = async (payload: QuestionSavePayload) => {
    let savedQuestion: Question;
    if (payload.id && payload.existing) {
      savedQuestion = await putRecord('questions', {
        ...payload.existing,
        subjectId: payload.subjectId,
        topicId: payload.topicId,
        type: payload.type,
        year: payload.year,
        correctAnswer: payload.correctAnswer || undefined,
        answerUrl: payload.answerUrl || undefined,
      });
    } else {
      savedQuestion = await addRecord('questions', {
        subjectId: payload.subjectId,
        topicId: payload.topicId,
        type: payload.type,
        year: payload.year,
        correctAnswer: payload.correctAnswer || undefined,
        answerUrl: payload.answerUrl || undefined,
        stage: 0,
        nextReviewAt: null,
        lastAttemptAt: null,
        revisitCount: 0,
      });
    }

    if (payload.removedAssetIds.length > 0) {
      await deleteAssetsByIds(payload.removedAssetIds);
    }
    if (payload.newFiles.length > 0) {
      await saveQuestionScreenshots(savedQuestion.id, payload.newFiles);
    }

    await updateSettings({
      lastSubjectId: payload.subjectId,
      lastTopicId: payload.topicId ?? '',
      lastType: payload.type,
    });
    await refresh();
    showToast(payload.id ? 'Question updated' : 'Question saved');
  };

  const handleDeleteQuestion = async (question: Question) => {
    const imgCount = data.assets.filter((a) => a.questionId === question.id).length;
    const attemptCount = data.attempts.filter((a) => a.questionId === question.id).length;
    const ok = window.confirm(
      `Permanently delete “${questionDisplayLabel(question)}” with ${imgCount} screenshot(s) and ${attemptCount} attempt(s)?`,
    );
    if (!ok) return;
    try {
      await deleteQuestionTransactional(question.id);
      if (activeQuestionId === question.id) setActiveQuestionId(null);
      if (questionDialog.open && questionDialog.question?.id === question.id) {
        setQuestionDialog({ open: false });
      }
      await refresh();
      showToast('Question deleted');
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not delete question.');
    }
  };

  // --- Sessions ---
  const startQueue = (filter: QueueFilter) => {
    const today = todayKey();
    const settings = getMainSettings();
    let queue: QueueItem[] = [];

    if (filter === 'mistakes') {
      queue = data.mistakes
        .filter((m) => !m.clearedAt && dayOf(m.dueAt) <= today)
        .map((m) => ({
          kind: 'mistake' as const,
          id: m.id,
          questionId: m.questionId,
          estimate: 3,
        }));
    } else if (filter === 'notes') {
      queue = data.notes
        .filter((n) => isNoteDueForRevision(n, data.noteRevisions, today))
        .map((n) => ({
          kind: 'note' as const,
          id: n.id,
          noteId: n.id,
          estimate: 5,
        }));
    } else if (filter === 'due-questions') {
      queue = data.questions
        .filter((q) => isQuestionDue(q, today))
        .map((q) => ({
          kind: 'question' as const,
          id: q.id,
          questionId: q.id,
          estimate: 3,
        }));
    } else if (filter === 'new-questions') {
      queue = data.questions
        .filter((q) => !q.lastAttemptAt && !isQuestionDue(q, today))
        .map((q) => ({
          kind: 'question' as const,
          id: q.id,
          questionId: q.id,
          estimate: 3,
        }));
    } else {
      queue = buildQueue({
        minutes: 0,
        questions: data.questions,
        attempts: data.attempts,
        cards: data.cards,
        mistakes: data.mistakes,
        notes: data.notes,
        noteRevisions: data.noteRevisions,
        events: data.events,
        today,
        examDate: settings.examDate,
      });
    }

    if (queue.length === 0) {
      showToast('Nothing waiting in that queue');
      return;
    }
    setActiveSession({ id: createId(), queue });
  };

  const startSingleItem = (item: QueueItem) => {
    setActiveSession({ id: createId(), queue: [item] });
  };

  const startTopicPractice = (topicId: string) => {
    const topicQuestions = data.questions.filter((q) => q.topicId === topicId);
    const topicNotes = data.notes.filter((n) => n.topicId === topicId);
    const queue: QueueItem[] = [
      ...topicQuestions.map((q) => ({
        kind: 'question' as const,
        id: q.id,
        questionId: q.id,
        estimate: 3,
      })),
      ...topicNotes.map((n) => ({
        kind: 'note' as const,
        id: n.id,
        noteId: n.id,
        estimate: 5,
      })),
    ];
    if (queue.length === 0) {
      showToast('Add a question or note to this topic first');
      return;
    }
    setActiveSession({ id: createId(), queue });
  };

  const startSingleQuestion = (question: Question, mistake?: Mistake) => {
    setActiveSession({
      id: createId(),
      queue: [
        mistake
          ? { kind: 'mistake', id: mistake.id, questionId: question.id, estimate: 3 }
          : { kind: 'question', id: question.id, questionId: question.id, estimate: 3 },
      ],
    });
  };

  const handleRecordQuestionAttempt = async ({
    sessionId,
    questionId,
    mistakeId,
    answer,
    correct,
    selfMarked,
    confidence,
    seconds,
    cause,
  }: {
    sessionId: string;
    questionId: string;
    mistakeId?: string;
    answer: string | string[];
    correct: boolean;
    selfMarked: boolean;
    confidence: Confidence;
    seconds: number;
    cause?: MistakeCause;
  }) => {
    const question = data.questions.find((q) => q.id === questionId);
    if (!question) throw new Error('Question not found.');

    const prevTopicStatus = question.topicId
      ? getTopicStatus(
          data.questions.filter((q) => q.topicId === question.topicId),
          data.attempts,
          data.mistakes,
        ).status
      : null;

    const today = todayKey();
    const settings = getMainSettings();
    const schedule = dueDate(
      question.stage,
      correct ? 'correct' : 'wrong',
      confidence,
      today,
      settings.examDate,
    );
    const timestamp = nowIso();

    await addRecord('attempts', {
      questionId,
      answer,
      correct,
      confidence: correct ? confidence : 'Guess',
      selfMarked,
      seconds,
      mistakeCategory: cause ?? null,
    });

    await putRecord('questions', {
      ...question,
      stage: schedule.stage,
      lastAttemptAt: timestamp,
      nextReviewAt: new Date(`${schedule.dueAt}T12:00:00`).toISOString(),
      revisitCount: (question.revisitCount ?? 0) + 1,
    });

    await addRecord('events', {
      type: 'question',
      questionId,
      completedAt: timestamp,
      correct,
      confidence: correct ? confidence : 'Guess',
      seconds,
      scheduledFor: schedule.dueAt,
      sessionId,
    });

    let clearedMistake = false;
    let outMistakeId = mistakeId;

    if (!correct) {
      const existing = data.mistakes.find((m) => m.questionId === questionId && !m.clearedAt);
      const saved = await addRecord('mistakes', {
        ...(existing ?? {}),
        id: existing?.id,
        questionId,
        category: cause || existing?.category || 'Needs a cause',
        missedAt: today,
        dueAt: addDays(today, 1),
        correctRetryDays: [],
        clearedAt: null,
        sureWrong: confidence === 'Solid',
      });
      outMistakeId = saved.id;
    } else if (mistakeId) {
      const existing = data.mistakes.find((m) => m.id === mistakeId && !m.clearedAt);
      if (existing) {
        const retryDays = [...new Set([...(existing.correctRetryDays ?? []), today])];
        const clear = shouldClearMistake(retryDays);
        await putRecord('mistakes', {
          ...existing,
          correctRetryDays: retryDays,
          dueAt: addDays(today, 1),
          clearedAt: clear ? timestamp : null,
        });
        clearedMistake = clear;
      }
    }

    const updatedData = await loadAllData();
    setData(updatedData);

    // Tactile progress pulse when a topic levels up!
    let changeLabel: string | undefined;
    if (clearedMistake) {
      changeLabel = `${questionDisplayLabel(question)}: Mistake cleared!`;
    } else if (mistakeId && correct) {
      changeLabel = `${questionDisplayLabel(question)}: Retry logged`;
    }
    if (question.topicId && prevTopicStatus) {
      const nextStatus = getTopicStatus(
        updatedData.questions.filter((q) => q.topicId === question.topicId),
        updatedData.attempts,
        updatedData.mistakes,
      ).status;
      if (nextStatus !== prevTopicStatus) {
        const t = updatedData.topics.find((item) => item.id === question.topicId);
        if (t) {
          showToast(`${t.name} → ${nextStatus}`);
          changeLabel = `${t.name}: ${prevTopicStatus} → ${nextStatus}`;
        }
      }
    }

    return {
      clearedMistake,
      mistakeId: outMistakeId,
      topicId: question.topicId,
      reason: schedule.reason,
      changeLabel,
    };
  };

  const handleUpdateMistakeAfterMiss = async ({
    questionId,
    mistakeId,
    cause,
    nextTimeText,
  }: {
    questionId: string;
    mistakeId?: string;
    cause?: MistakeCause;
    nextTimeText?: string;
  }) => {
    const question = data.questions.find((q) => q.id === questionId);
    const mistake = mistakeId
      ? data.mistakes.find((m) => m.id === mistakeId)
      : data.mistakes.find((m) => m.questionId === questionId && !m.clearedAt);

    if (mistake && (cause || nextTimeText)) {
      await putRecord('mistakes', {
        ...mistake,
        category: cause || mistake.category,
        nextTime: nextTimeText || mistake.nextTime,
      });
    }

    // Create a recall card ONLY if the user wrote something in "Next time I will…"
    if (nextTimeText && nextTimeText.trim()) {
      await addRecord('cards', {
        front: `Next time I will… ${nextTimeText.trim()}`,
        back: question ? questionDisplayLabel(question) : 'Recall',
        questionId,
        topicId: question?.topicId ?? null,
        mistakeId: mistake?.id,
        stage: 0,
        dueAt: addDays(todayKey(), 1),
      });
    }

    await refresh();
  };

  const handleRecordCardReview = async ({
    sessionId,
    cardId,
    score,
    seconds,
  }: {
    sessionId: string;
    cardId: string;
    score: 'Again' | 'Hard' | 'Good';
    seconds: number;
  }) => {
    const card = data.cards.find((c) => c.id === cardId);
    if (!card) return;
    const correct = score !== 'Again';
    const confidence: Confidence = score === 'Good' ? 'Solid' : score === 'Hard' ? 'Shaky' : 'Guess';
    const schedule = dueDate(
      card.stage,
      correct ? 'correct' : 'wrong',
      confidence,
      todayKey(),
      getMainSettings().examDate,
    );
    const timestamp = nowIso();
    await putRecord('cards', {
      ...card,
      stage: schedule.stage,
      dueAt: schedule.dueAt,
      lastReviewedAt: timestamp,
    });
    await addRecord('events', {
      type: 'card',
      cardId: card.id,
      completedAt: timestamp,
      correct,
      confidence,
      seconds,
      scheduledFor: schedule.dueAt,
      sessionId,
    });
    await refresh();
  };

  // --- Backup / Restore / Clear ---
  const handleExportBackup = async () => {
    try {
      const payload = await exportBackup();
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `gate-os-backup-${todayKey()}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      await updateSettings({ lastBackupAt: nowIso() });
      showToast('Backup exported');
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not export backup.');
    }
  };

  const handleRestoreBackup = async (file: File) => {
    try {
      const raw = JSON.parse(await file.text());
      const ok = window.confirm('Restore this backup and replace all current local records?');
      if (!ok) return;
      await restoreBackup(raw);
      setActiveTopicId(null);
      setActiveQuestionId(null);
      await refresh();
      showToast('Backup restored');
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not restore backup.');
    }
  };

  const handleLoadSampleData = async () => {
    const ok = window.confirm(
      'Replace current study records with sample GATE CSE data for testing? Default subjects and settings will be kept.',
    );
    if (!ok) return;
    try {
      await loadSampleStudyData();
      setActiveTopicId(null);
      setActiveQuestionId(null);
      await refresh();
      showToast('Sample data loaded');
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not load sample data.');
    }
  };

  const handleClearAllStudyData = async () => {
    const ok = window.confirm(
      'Permanently clear ALL topics, notes, questions, attempts, mistakes, cards, and screenshots? Default subjects and settings will be kept.',
    );
    if (!ok) return;
    try {
      await clearAllStudyData();
      setActiveTopicId(null);
      setActiveQuestionId(null);
      await refresh();
      showToast('All study data cleared');
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : 'Could not clear study data.');
    }
  };

  // Global Ctrl+V capture: active only when no dialog, session, or text input is focused.
  useEffect(() => {
    const anyDialogOpen = topicDialog.open || noteDialog.open || questionDialog.open || Boolean(activeSession);
    if (anyDialogOpen) return;

    const handleGlobalPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const items = event.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            files.push(
              new File([blob], `quick-${Date.now()}-${files.length + 1}.png`, {
                type: blob.type || 'image/png',
              }),
            );
          }
        }
      }
      if (files.length > 0) {
        event.preventDefault();
        setPastedQuickFiles(files);
        return;
      }
      const text = event.clipboardData?.getData('text/plain')?.trim() ?? '';
      if (/^https?:\/\/\S+$/i.test(text)) {
        event.preventDefault();
        setPastedQuickUrl({ url: text });
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [topicDialog.open, noteDialog.open, questionDialog.open, activeSession]);

  const handleQuickSaveQuestion = async (payload: QuickQuestionPayload) => {
    const saved = await addRecord('questions', {
      subjectId: payload.subjectId,
      topicId: payload.topicId,
      type: payload.type,
      correctAnswer: payload.correctAnswer || undefined,
      answerUrl: payload.answerUrl || undefined,
      stage: 0,
      nextReviewAt: null,
      lastAttemptAt: null,
      revisitCount: 0,
    });
    if (payload.files.length > 0) {
      await saveQuestionScreenshots(saved.id, payload.files);
    }
    await updateSettings({
      lastSubjectId: payload.subjectId,
      lastTopicId: payload.topicId ?? '',
      lastType: payload.type,
    });
    await refresh();
    showToast('Question saved', {
      actionLabel: 'Add details',
      onAction: () => {
        setQuestionDialog({ open: true, question: saved });
      },
    });
  };

  const handleQuickSaveNote = async (payload: QuickNotePayload) => {
    let topicId = payload.topicId;
    let topicName = payload.title;
    if (topicId) {
      topicName = data.topics.find((t) => t.id === topicId)?.name || payload.title;
    } else {
      const createdTopic = await addRecord('topics', {
        subjectId: payload.subjectId,
        name: payload.title,
        order: data.topics.length,
      });
      topicId = createdTopic.id;
      topicName = createdTopic.name;
    }

    let concept = data.concepts.find((c) => c.topicId === topicId);
    if (!concept) {
      concept = await addRecord('concepts', {
        name: topicName,
        subjectId: payload.subjectId,
        topicId,
      });
    }
    const savedNote = await addRecord('notes', {
      conceptId: concept.id,
      topicId,
      title: payload.title,
      url: payload.url || undefined,
      keyTrap: payload.keyTrap || undefined,
      sourceTool: payload.url ? 'Google Sites' : 'Saved note',
    });
    await updateSettings({ lastSubjectId: payload.subjectId, lastTopicId: topicId });
    await refresh();
    showToast('Concept note saved', {
      actionLabel: 'Revise now',
      onAction: () => {
        setActiveSession({
          id: createId(),
          queue: [{ kind: 'note', id: savedNote.id, noteId: savedNote.id, estimate: 5 }],
        });
      },
    });
  };

  const openAddQuestion = (opts?: { defaultSubjectId?: string; defaultTopicId?: string | null }) => {
    const settings = getMainSettings();
    setQuestionDialog({
      open: true,
      question: null,
      defaultSubjectId: opts?.defaultSubjectId || settings.lastSubjectId || data.subjects[0]?.id,
      defaultTopicId:
        opts?.defaultTopicId !== undefined ? opts.defaultTopicId : settings.lastTopicId || null,
    });
  };

  if (!ready) {
    return (
      <div className="content">
        <p className="helper">Loading local study notebook…</p>
      </div>
    );
  }

  const activeTopic = activeTopicId ? data.topics.find((t) => t.id === activeTopicId) : null;
  const activeQuestion = activeQuestionId
    ? data.questions.find((q) => q.id === activeQuestionId)
    : null;

  let mainContent = null;
  if (view === 'today') {
    mainContent = (
      <TodayView
        data={data}
        onStartQueue={startQueue}
        onStartSingleItem={startSingleItem}
        onOpenSubjectTopics={(subjectId) => {
          setTopicSubjectFilter(subjectId);
          setView('topics');
          setActiveTopicId(null);
        }}
        onNavigateMistakes={() => {
          setView('mistakes');
          setActiveQuestionId(null);
        }}
      />
    );
  } else if (view === 'topics') {
    mainContent = activeTopic ? (
      <TopicDetailView
        topic={activeTopic}
        data={data}
        onBack={() => setActiveTopicId(null)}
        onPracticeTopic={startTopicPractice}
        onEditTopic={(topic) => setTopicDialog({ open: true, topic })}
        onDeleteTopic={(topic) => void handleDeleteTopic(topic)}
        onAddNote={(topic) => setNoteDialog({ open: true, topic, note: null })}
        onEditNote={(note) => setNoteDialog({ open: true, note })}
        onReviseNote={(note) =>
          setActiveSession({
            id: createId(),
            queue: [{ kind: 'note', id: note.id, noteId: note.id, estimate: 5 }],
          })
        }
        onDeleteNote={(note) => void handleDeleteNote(note)}
        onRecordNoteOutcome={(note, outcome, retention) =>
          void handleRecordNoteOutcome(note, outcome, retention)
        }
        onDeleteNoteRevision={(rev) => void handleDeleteNoteRevision(rev)}
        onDeleteCard={(card) => void handleDeleteCard(card)}
        onAddQuestion={(topic) =>
          openAddQuestion({ defaultSubjectId: topic.subjectId, defaultTopicId: topic.id })
        }
        onOpenQuestion={(qId) => {
          setView('questions');
          setActiveQuestionId(qId);
        }}
      />
    ) : (
      <TopicsView
        data={data}
        selectedSubjectId={topicSubjectFilter}
        search={topicSearch}
        onSelectSubject={setTopicSubjectFilter}
        onSearchChange={setTopicSearch}
        onAddTopic={() => setTopicDialog({ open: true, topic: null })}
        onOpenTopic={setActiveTopicId}
        onEditTopic={(topic) => setTopicDialog({ open: true, topic })}
        onDeleteTopic={(topic) => void handleDeleteTopic(topic)}
      />
    );
  } else if (view === 'questions') {
    mainContent = activeQuestion ? (
      <QuestionDetailView
        question={activeQuestion}
        data={data}
        onBack={() => setActiveQuestionId(null)}
        onPractice={(q) => startSingleQuestion(q)}
        onEdit={(q) => setQuestionDialog({ open: true, question: q })}
        onDelete={(q) => void handleDeleteQuestion(q)}
        onDeleteAttempt={(a) => void handleDeleteAttempt(a)}
      />
    ) : (
      <QuestionsView
        data={data}
        selectedSubjectId={questionSubjectFilter}
        statusFilter={questionStatusFilter}
        search={questionSearch}
        onSelectSubject={setQuestionSubjectFilter}
        onSelectStatus={setQuestionStatusFilter}
        onSearchChange={setQuestionSearch}
        onAddQuestion={() => openAddQuestion()}
        onOpenQuestion={(q) => setActiveQuestionId(q.id)}
      />
    );
  } else if (view === 'mistakes') {
    mainContent = (
      <MistakesView
        data={data}
        onRetryMistake={(mistake) => {
          const q = data.questions.find((item) => item.id === mistake.questionId);
          if (q) startSingleQuestion(q, mistake);
        }}
        onDeleteMistake={(m) => void handleDeleteMistake(m)}
        onOpenQuestion={(qId) => {
          setView('questions');
          setActiveQuestionId(qId);
        }}
      />
    );
  } else {
    mainContent = (
      <SettingsView
        data={data}
        onUpdateExamDate={(examDate) => updateSettings({ examDate })}
        onUpdateTheme={(theme) => updateSettings({ theme })}
        onExportBackup={handleExportBackup}
        onRestoreBackup={handleRestoreBackup}
        onLoadSampleData={handleLoadSampleData}
        onClearAllStudyData={handleClearAllStudyData}
      />
    );
  }

  return (
    <>
      {!activeSession && (
        <Layout
          activeView={view}
          pageLabel={PAGE_LABELS[view]}
          isDark={isDark}
          onToggleTheme={() => void updateSettings({ theme: isDark ? 'light' : 'dark' })}
          onNavigate={handleNavigate}
          onAddQuestion={() => openAddQuestion()}
          storageError={storageError}
          onDismissError={() => setStorageError(null)}
        >
          {view !== 'settings' && (
            <QuickCaptureBar
              subjects={data.subjects}
              topics={data.topics}
              defaultSubjectId={getMainSettings().lastSubjectId || data.subjects[0]?.id || ''}
              defaultType={getMainSettings().lastType || 'MCQ'}
              pastedFiles={pastedQuickFiles}
              pastedUrl={pastedQuickUrl}
              onClearPastedFiles={clearPastedQuickFiles}
              onClearPastedUrl={clearPastedQuickUrl}
              onSaveQuestion={handleQuickSaveQuestion}
              onSaveNote={handleQuickSaveNote}
            />
          )}
          {mainContent}
        </Layout>
      )}

      {topicDialog.open && (
        <TopicFormDialog
          subjects={data.subjects}
          initialTopic={topicDialog.topic}
          defaultSubjectId={topicSubjectFilter || data.subjects[0]?.id}
          onSave={handleSaveTopic}
          onClose={() => setTopicDialog({ open: false })}
        />
      )}

      {noteDialog.open && (
        <NoteFormDialog
          initialNote={noteDialog.note}
          onSave={handleSaveNote}
          onClose={() => setNoteDialog({ open: false })}
        />
      )}

      {questionDialog.open && (
        <QuestionFormDialog
          subjects={data.subjects}
          topics={data.topics}
          existingAssets={data.assets}
          initialQuestion={questionDialog.question}
          defaultSubjectId={questionDialog.defaultSubjectId}
          defaultTopicId={questionDialog.defaultTopicId}
          defaultType={getMainSettings().lastType || 'MCQ'}
          onSave={handleSaveQuestion}
          onDelete={(q) => void handleDeleteQuestion(q)}
          onClose={() => setQuestionDialog({ open: false })}
        />
      )}

      {activeSession && (
        <StudySessionOverlay
          sessionId={activeSession.id}
          queue={activeSession.queue}
          data={data}
          onRecordQuestionAttempt={handleRecordQuestionAttempt}
          onUpdateMistakeAfterMiss={handleUpdateMistakeAfterMiss}
          onRecordCardReview={handleRecordCardReview}
          onRecordNoteRevision={({ sessionId, noteId, outcome, retention, seconds }) => {
            const note = data.notes.find((n) => n.id === noteId);
            if (!note) return Promise.resolve();
            return handleRecordNoteOutcome(note, outcome, retention, sessionId, seconds);
          }}
          onUpdateNoteQuestions={async (noteId, recallQuestions) => {
            const note = data.notes.find((n) => n.id === noteId);
            if (!note) return;
            await putRecord('notes', {
              ...note,
              recallQuestions: recallQuestions.length ? recallQuestions : undefined,
            });
            await refresh();
            showToast('Traversal questions updated');
          }}
          hasMoreWaiting={
            buildQueue({
              minutes: 0,
              questions: data.questions,
              attempts: data.attempts,
              cards: data.cards,
              mistakes: data.mistakes,
              notes: data.notes,
              noteRevisions: data.noteRevisions,
              events: data.events,
              today: todayKey(),
              examDate: getMainSettings().examDate,
            }).length > 0
          }
          onDoOneMore={() => {
            const remaining = buildQueue({
              minutes: 0,
              questions: data.questions,
              attempts: data.attempts,
              cards: data.cards,
              mistakes: data.mistakes,
              notes: data.notes,
              noteRevisions: data.noteRevisions,
              events: data.events,
              today: todayKey(),
              examDate: getMainSettings().examDate,
            });
            if (remaining.length > 0) {
              setActiveSession({ id: createId(), queue: [remaining[0]] });
            } else {
              setActiveSession(null);
            }
          }}
          onExit={() => {
            setActiveSession(null);
            void refresh();
          }}
        />
      )}

      <Toast
        message={toast?.message ?? null}
        actionLabel={toast?.actionLabel}
        onAction={toast?.onAction}
      />
    </>
  );
}
