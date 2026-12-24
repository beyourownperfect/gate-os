import type { AppData } from '../types/models';
import { DEFAULT_EXAM_DATE, SESSION_DURATIONS } from '../types/models';
import {
  dayOf,
  daysBetween,
  getCompletedRoundsToday,
  isNoteDueForRevision,
  isQuestionDue,
  todayKey,
} from '../domain/study';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';

interface TodayViewProps {
  data: AppData;
  onSelectDuration: (minutes: 15 | 25 | 50) => void;
  onStartSession: (minutes: 15 | 25 | 50) => void;
}

export function TodayView({ data, onSelectDuration, onStartSession }: TodayViewProps) {
  const today = todayKey();
  const settings = data.settings.find((s) => s.id === 'main');
  const examDate = settings?.examDate || DEFAULT_EXAM_DATE;
  const sessionMinutes = settings?.sessionMinutes || 25;
  const daysLeft = Math.max(0, daysBetween(today, examDate));

  const dueMistakes = data.mistakes.filter((m) => !m.clearedAt && dayOf(m.dueAt) <= today).length;
  const dueCards = data.cards.filter((c) => dayOf(c.dueAt) <= today).length;
  const dueQuestions = data.questions.filter((q) => isQuestionDue(q, today)).length;
  const dueNotes = data.notes.filter((n) => isNoteDueForRevision(n, data.noteRevisions, today)).length;
  const newQuestions = data.questions.filter((q) => !q.lastAttemptAt && !isQuestionDue(q, today)).length;

  const rounds = getCompletedRoundsToday(data.events, today);

  const todayEvents = data.events.filter((e) => dayOf(e.completedAt) === today);
  const doneQuestions = todayEvents.filter((e) => e.type === 'question').length;
  const doneNotes = todayEvents.filter((e) => e.type === 'note').length;
  const doneCards = todayEvents.filter((e) => e.type === 'card').length;
  const logParts: string[] = [];
  if (doneQuestions) logParts.push(`${doneQuestions} question${doneQuestions === 1 ? '' : 's'}`);
  if (doneNotes) logParts.push(`${doneNotes} note${doneNotes === 1 ? '' : 's'}`);
  if (doneCards) logParts.push(`${doneCards} card${doneCards === 1 ? '' : 's'}`);

  const waitingParts: string[] = [];
  if (dueMistakes) waitingParts.push(`${dueMistakes} mistake${dueMistakes === 1 ? '' : 's'}`);
  if (dueCards) waitingParts.push(`${dueCards} card${dueCards === 1 ? '' : 's'}`);
  if (dueQuestions) waitingParts.push(`${dueQuestions} question${dueQuestions === 1 ? '' : 's'}`);
  if (dueNotes) waitingParts.push(`${dueNotes} note${dueNotes === 1 ? '' : 's'}`);
  if (newQuestions) waitingParts.push(`${newQuestions} new question${newQuestions === 1 ? '' : 's'}`);

  const waitingSummary = waitingParts.length
    ? `${waitingParts.join(', ')} waiting`
    : 'Nothing due. Add a question or topic note to begin.';

  return (
    <section className="today-page">
      <p className="days-line">{daysLeft} days left until GATE</p>
      <h1>Today</h1>

      <div className="box start-panel">
        <div className="chip-row" role="group" aria-label="Session duration">
          {SESSION_DURATIONS.map((minutes) => (
            <Chip
              key={minutes}
              selected={sessionMinutes === minutes}
              onClick={() => onSelectDuration(minutes)}
            >
              {minutes} min
            </Chip>
          ))}
        </div>

        <Button variant="primary" onClick={() => onStartSession(sessionMinutes)}>
          Start
        </Button>
      </div>

      <p className="waiting-line">{waitingSummary}</p>

      <div className="round-dots" aria-label={`${rounds} of 4 sessions completed today`}>
        {[0, 1, 2, 3].map((idx) => (
          <span key={idx} className={`round-dot ${rounds > idx ? 'done' : ''}`} />
        ))}
        <span className="helper">{rounds}/4 today</span>
      </div>

      {logParts.length > 0 && (
        <div className="today-log">
          Completed today: <b>{logParts.join(' · ')}</b>
        </div>
      )}
    </section>
  );
}
