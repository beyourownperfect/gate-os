import type {
  Attempt,
  Confidence,
  Mistake,
  Note,
  NoteRevision,
  Question,
  QuestionType,
  QueueItem,
  RecallCard,
  ReviewEvent,
  TopicStatus,
} from '../types/models';

export const SOLID_INTERVALS = [7, 21, 45] as const;
export const STAGE_INTERVALS = [1, 3, 7, 21, 45] as const;

export function dayOf(value: string | Date | null | undefined): string {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function todayKey(): string {
  return dayOf(new Date());
}

export function addDays(day: string, count: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y, m - 1, d, 12);
  date.setDate(date.getDate() + count);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

export function daysBetween(from: string, to: string): number {
  const f = dayOf(from);
  const t = dayOf(to);
  if (!f || !t) return 0;
  return Math.round((Date.parse(`${t}T12:00:00Z`) - Date.parse(`${f}T12:00:00Z`)) / 86400000);
}

/**
 * Deterministic question/card review schedule:
 * - wrong or Guess -> 1 day (stage 0)
 * - Shaky -> 3 days (stage 1)
 * - Solid -> 7 days (stage 2), then 21 days (stage 3), then 45 days (stage 4)
 * Capped at one day before examDate (never before today).
 */
export function dueDate(
  currentStage: number | undefined,
  outcome: 'correct' | 'wrong',
  confidence: Confidence,
  today: string,
  examDate?: string,
): { stage: number; days: number; dueAt: string; reason: string } {
  let stage: number;
  let days: number;
  let reason: string;

  if (outcome === 'wrong') {
    stage = 0;
    days = 1;
    reason = 'Wrong answer → revisit in 1 day';
  } else if (confidence === 'Guess') {
    stage = 0;
    days = 1;
    reason = 'Guess → revisit in 1 day';
  } else if (confidence === 'Shaky') {
    stage = 1;
    days = 3;
    reason = 'Shaky → revisit in 3 days';
  } else {
    const prev = Math.max(0, Number(currentStage) || 0);
    if (prev < 2) {
      stage = 2;
      days = 7;
    } else if (prev === 2) {
      stage = 3;
      days = 21;
    } else {
      stage = 4;
      days = 45;
    }
    reason = `Solid → revisit in ${days} days`;
  }

  let next = addDays(today, days);
  if (examDate) {
    const cap = addDays(examDate, -1);
    if (next > cap) next = cap;
    if (next < today) next = today;
  }

  return { stage, days, dueAt: next, reason };
}

/**
 * Matches user answer against stored answer key.
 * Returns null if no key is stored (triggers self-marking).
 */
export function isCorrect(
  type: QuestionType,
  answer: string | string[] | null | undefined,
  key: string | null | undefined,
): boolean | null {
  if (!String(key ?? '').trim()) return null;
  const norm = (x: string) => String(x).trim().toUpperCase().replace(/\s+/g, '');

  if (type === 'MSQ') {
    const userTokens = (
      Array.isArray(answer) ? answer : String(answer ?? '').split(/[ ,]+/)
    )
      .map(norm)
      .filter(Boolean);
    const keyTokens = String(key).split(/[ ,]+/).map(norm).filter(Boolean);
    const uniqueUser = [...new Set(userTokens)].sort();
    const uniqueKey = [...new Set(keyTokens)].sort();
    return (
      uniqueUser.length === uniqueKey.length &&
      uniqueUser.every((v, i) => v === uniqueKey[i])
    );
  }

  if (type === 'NAT') {
    const raw = Array.isArray(answer) ? answer[0] : answer;
    const n = Number(String(raw ?? '').trim());
    if (!String(raw ?? '').trim() || !Number.isFinite(n)) return false;

    const rangeMatch = String(key)
      .trim()
      .match(/^(-?\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(-?\d+(?:\.\d+)?)$/i);
    if (rangeMatch) {
      const a = Number(rangeMatch[1]);
      const b = Number(rangeMatch[2]);
      return n >= Math.min(a, b) && n <= Math.max(a, b);
    }

    const target = Number(String(key).trim());
    return Number.isFinite(target) && Math.abs(n - target) <= 1e-6;
  }

  const single = Array.isArray(answer) ? answer[0] : answer;
  return norm(single ?? '') === norm(String(key));
}

export function getTopicStatus(
  topicQuestions: Question[],
  allAttempts: Attempt[],
  allMistakes: Mistake[],
): { status: TopicStatus; openMistakes: number; correctDays: number } {
  const qIds = new Set(topicQuestions.map((q) => q.id));
  const openMistakes = allMistakes.filter((m) => !m.clearedAt && qIds.has(m.questionId)).length;
  const topicAttempts = allAttempts.filter((a) => qIds.has(a.questionId));
  const correctDays = new Set(
    topicAttempts.filter((a) => a.correct).map((a) => dayOf(a.createdAt)),
  ).size;

  const hasAttempt =
    topicAttempts.length > 0 || topicQuestions.some((q) => Boolean(q.lastAttemptAt));

  let status: TopicStatus;
  if (correctDays >= 2 && openMistakes === 0) {
    status = 'Retained';
  } else if (correctDays >= 1) {
    status = 'Practised';
  } else if (hasAttempt) {
    status = 'Studied';
  } else {
    status = 'Not started';
  }

  return { status, openMistakes, correctDays };
}

export function shouldClearMistake(correctRetryDays: string[]): boolean {
  return new Set(correctRetryDays.map(dayOf).filter(Boolean)).size >= 2;
}

export function getNoteRevisionStats(
  noteId: string,
  revisions: NoteRevision[],
): { completeCount: number; incompleteCount: number; history: NoteRevision[] } {
  const history = revisions
    .filter((r) => r.noteId === noteId)
    .sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt));
  return {
    completeCount: history.filter((r) => r.outcome === 'complete').length,
    incompleteCount: history.filter((r) => r.outcome === 'incomplete').length,
    history,
  };
}

export function getConceptRevisionStats(
  conceptId: string,
  revisions: NoteRevision[],
): { completeCount: number; incompleteCount: number; history: NoteRevision[] } {
  const history = revisions
    .filter((r) => r.conceptId === conceptId)
    .sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt));
  return {
    completeCount: history.filter((r) => r.outcome === 'complete').length,
    incompleteCount: history.filter((r) => r.outcome === 'incomplete').length,
    history,
  };
}

export function isNoteDueForRevision(
  note: Note,
  revisions: NoteRevision[],
  today: string,
): boolean {
  const stats = getNoteRevisionStats(note.id, revisions);
  if (stats.history.length === 0) return true;
  const latest = stats.history[0];
  const latestDay = dayOf(latest.reviewedAt);
  if (latest.outcome === 'incomplete') {
    // Re-queue on a subsequent day so it stays visible without looping in the same session.
    return latestDay < today;
  }
  const intervalDays =
    stats.completeCount >= 3 ? 21 : stats.completeCount === 2 ? 7 : 3;
  return addDays(latestDay, intervalDays) <= today;
}

export function isQuestionDue(question: Question, today: string): boolean {
  return Boolean(question.nextReviewAt) && dayOf(question.nextReviewAt) <= today;
}

export function safeUrl(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}

export function questionDisplayLabel(q: Pick<Question, 'title' | 'year' | 'number' | 'type'>): string {
  const title = q.title?.trim();
  if (title) return title;
  if (q.year) {
    return q.number ? `GATE CSE ${q.year} #${q.number}` : `GATE CSE ${q.year}`;
  }
  return `${q.type || 'MCQ'} Question`;
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return 'Not yet';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Not yet';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export interface BuildQueueInput {
  minutes: number;
  questions: Question[];
  attempts: Attempt[];
  cards: RecallCard[];
  mistakes: Mistake[];
  notes: Note[];
  noteRevisions: NoteRevision[];
  events?: ReviewEvent[];
  today: string;
  examDate?: string;
}

export function buildQueue({
  minutes,
  questions,
  attempts,
  cards,
  mistakes,
  notes,
  noteRevisions,
  events = [],
  today,
  examDate,
}: BuildQueueInput): QueueItem[] {
  const attemptedQIds = new Set(attempts.map((a) => a.questionId));
  const isDueDay = (dateVal: string | null | undefined) => {
    const d = dayOf(dateVal);
    return Boolean(d) && d <= today;
  };
  const nearExam = Boolean(examDate && daysBetween(today, examDate) >= 0 && daysBetween(today, examDate) <= 7);

  const openMistakes = mistakes.filter((m) => !m.clearedAt);
  const dueMistakes = (nearExam ? openMistakes : openMistakes.filter((m) => isDueDay(m.dueAt))).sort(
    (a, b) => (b.sureWrong ? 1 : 0) - (a.sureWrong ? 1 : 0) || dayOf(a.dueAt).localeCompare(dayOf(b.dueAt)),
  );

  const dueCards = (nearExam ? cards : cards.filter((c) => isDueDay(c.dueAt))).sort(
    (a, b) => (Number(a.stage) || 0) - (Number(b.stage) || 0) || dayOf(a.dueAt).localeCompare(dayOf(b.dueAt)),
  );

  const dueQuestions = questions
    .filter((q) => isQuestionDue(q, today))
    .sort((a, b) => dayOf(a.nextReviewAt).localeCompare(dayOf(b.nextReviewAt)));

  const dueNotes = notes.filter((n) => isNoteDueForRevision(n, noteRevisions, today));

  // Interleave new (unattempted) questions across topics/subjects.
  const rawNew = questions.filter((q) => !attemptedQIds.has(q.id) && !isQuestionDue(q, today));
  const groups = new Map<string, Question[]>();
  for (const q of rawNew) {
    const key = q.topicId || q.subjectId || '';
    const list = groups.get(key) ?? [];
    list.push(q);
    groups.set(key, list);
  }
  const interleavedNew: Question[] = [];
  while ([...groups.values()].some((g) => g.length > 0)) {
    for (const g of groups.values()) {
      const next = g.shift();
      if (next) interleavedNew.push(next);
    }
  }

  const estimateQuestion = (questionId: string, fallback: number): number => {
    const history = attempts.filter((a) => a.questionId === questionId && Number.isFinite(a.seconds) && a.seconds > 0);
    if (!history.length) return fallback;
    return Math.max(1, Math.round(history.reduce((sum, a) => sum + a.seconds, 0) / history.length / 60));
  };

  const estimateCard = (cardId: string): number => {
    const history = events.filter(
      (e) => e.type === 'card' && e.cardId === cardId && Number.isFinite(e.seconds) && (e.seconds ?? 0) > 0,
    );
    if (!history.length) return 1;
    return Math.max(0.5, Math.round(history.reduce((sum, e) => sum + (e.seconds ?? 0), 0) / history.length / 60));
  };

  const seenQuestions = new Set<string>();
  const backlog: QueueItem[] = [];
  let remaining = minutes;

  const tryAdd = (item: QueueItem) => {
    if (item.questionId && seenQuestions.has(item.questionId)) return;
    if (backlog.length > 0 && !nearExam && item.estimate > remaining) return;
    if (item.questionId) seenQuestions.add(item.questionId);
    backlog.push(item);
    remaining -= item.estimate;
  };

  for (const m of dueMistakes) {
    tryAdd({
      kind: 'mistake',
      id: m.id,
      questionId: m.questionId,
      estimate: estimateQuestion(m.questionId, 3),
    });
  }

  for (const c of dueCards) {
    tryAdd({
      kind: 'card',
      id: c.id,
      cardId: c.id,
      questionId: c.questionId,
      estimate: estimateCard(c.id),
    });
  }

  for (const q of dueQuestions) {
    tryAdd({
      kind: 'question',
      id: q.id,
      questionId: q.id,
      estimate: estimateQuestion(q.id, 3),
    });
  }

  for (const n of dueNotes) {
    tryAdd({
      kind: 'note',
      id: n.id,
      noteId: n.id,
      estimate: 5,
    });
  }

  for (const q of interleavedNew) {
    tryAdd({
      kind: 'question',
      id: q.id,
      questionId: q.id,
      estimate: estimateQuestion(q.id, 3),
    });
  }

  return backlog;
}

export function getCompletedRoundsToday(events: ReviewEvent[], today: string): number {
  const sessionIds = new Set(
    events
      .filter((e) => Boolean(e.sessionId) && dayOf(e.completedAt) === today)
      .map((e) => e.sessionId),
  );
  return Math.min(4, sessionIds.size);
}
