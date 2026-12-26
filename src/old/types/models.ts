export type QuestionType = 'MCQ' | 'MSQ' | 'NAT';
export type Confidence = 'Guess' | 'Shaky' | 'Solid';
export type MistakeCause = 'Concept gap' | 'Misread' | 'Calculation' | 'Recall';
export type TopicStatus = 'Not started' | 'Studied' | 'Practised' | 'Retained';
export type NoteRevisionOutcome = 'incomplete' | 'complete';
export type NoteRetention = 'fuzzy' | 'partial' | 'teach';

export type NavView = 'today' | 'topics' | 'questions' | 'mistakes' | 'settings';

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface Subject extends BaseRecord {
  name: string;
  color: string;
  order: number;
}

export interface Topic extends BaseRecord {
  subjectId: string;
  name: string;
  order: number;
}

export interface Concept extends BaseRecord {
  subjectId: string;
  topicId: string | null;
  subtopic?: string;
  name: string;
  description?: string;
  understanding?: 'weak' | 'partial' | 'strong';
  personalNotes?: string;
  lastReviewedAt?: string;
}

export interface Question extends BaseRecord {
  title?: string;
  statement?: string;
  answerUrl?: string;
  subjectId: string;
  topicId: string | null;
  conceptIds?: string[];
  year?: number | string;
  number?: number | string;
  type: QuestionType;
  difficulty?: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
  source?: string;
  personalNotes?: string;
  stage?: number;
  nextReviewAt?: string | null;
  lastAttemptAt?: string | null;
  revisitCount?: number;
}

export interface Attempt extends BaseRecord {
  questionId: string;
  answer: string | string[];
  correct: boolean;
  confidence: Confidence;
  selfMarked?: boolean;
  seconds: number;
  reasoning?: string;
  mistakeCategory?: MistakeCause | string | null;
}

export interface RecallQuestion {
  id: string;
  prompt: string;
  hint?: string;
}

export interface Note extends BaseRecord {
  conceptId: string;
  topicId?: string | null;
  title: string;
  url?: string;
  keyTrap?: string;
  recallSkeleton?: string;
  recallQuestions?: RecallQuestion[];
  sourceTool?: string;
  description?: string;
}

export interface NoteRevision extends BaseRecord {
  noteId: string;
  conceptId: string;
  topicId: string | null;
  outcome: NoteRevisionOutcome;
  retention?: NoteRetention;
  stage?: number;
  nextReviewAt?: string;
  reviewedAt: string;
  sessionId?: string;
}

export interface Asset extends BaseRecord {
  noteId?: string;
  questionId?: string;
  name: string;
  mimeType: string;
  size: number;
  blob: Blob;
}

export interface ReviewEvent extends BaseRecord {
  type: 'question' | 'card' | 'note';
  questionId?: string;
  cardId?: string;
  noteId?: string;
  completedAt: string;
  correct?: boolean;
  confidence?: Confidence;
  seconds?: number;
  scheduledFor?: string;
  sessionId?: string;
}

export interface RecallCard extends BaseRecord {
  front: string;
  back: string;
  topicId: string | null;
  questionId?: string;
  mistakeId?: string;
  stage: number;
  dueAt: string;
  lastReviewedAt?: string;
}

export interface Mistake extends BaseRecord {
  questionId: string;
  category: MistakeCause | string;
  nextTime?: string;
  missedAt: string;
  dueAt: string;
  correctRetryDays: string[];
  clearedAt: string | null;
  sureWrong?: boolean;
  cardId?: string;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export interface Settings extends BaseRecord {
  id: 'main';
  examDate: string;
  sessionMinutes: 15 | 25 | 50;
  theme?: ThemeMode;
  lastSubjectId?: string;
  lastTopicId?: string;
  lastType?: QuestionType;
  intervals?: number[];
  prompt?: string;
  lastBackupAt?: string;
}

export type StoreName =
  | 'subjects'
  | 'topics'
  | 'concepts'
  | 'questions'
  | 'attempts'
  | 'notes'
  | 'noteRevisions'
  | 'assets'
  | 'events'
  | 'settings'
  | 'cards'
  | 'mistakes';

export interface AppData {
  subjects: Subject[];
  topics: Topic[];
  concepts: Concept[];
  questions: Question[];
  attempts: Attempt[];
  notes: Note[];
  noteRevisions: NoteRevision[];
  assets: Asset[];
  events: ReviewEvent[];
  settings: Settings[];
  cards: RecallCard[];
  mistakes: Mistake[];
}

export interface QueueItem {
  kind: 'mistake' | 'card' | 'question' | 'note';
  id: string;
  questionId?: string;
  cardId?: string;
  noteId?: string;
  estimate: number;
}

export interface SerializedAsset extends Omit<Asset, 'blob'> {
  blob: string;
}

export interface BackupPayload {
  format: 'gate-os-backup';
  version: 1 | 2;
  exportedAt: string;
  records: {
    [K in StoreName]?: K extends 'assets' ? SerializedAsset[] : AppData[K];
  };
}

export const MISTAKE_CAUSES: MistakeCause[] = [
  'Concept gap',
  'Misread',
  'Calculation',
  'Recall',
];

export const QUESTION_TYPES: QuestionType[] = ['MCQ', 'MSQ', 'NAT'];

export const SESSION_DURATIONS: Array<15 | 25 | 50> = [15, 25, 50];

export const DEFAULT_EXAM_DATE = '2027-02-06';
