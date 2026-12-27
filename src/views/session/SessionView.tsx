// The study session: a path of steps on the left, one step at a time on the right.
import { useEffect, useRef, useState } from 'react';
import { END, newDraft, readPlace, savePlace, type Draft, type Place } from '../../data/place';
import { countSteps, nextStep, seenBefore, topicState } from '../../domain/log';
import { questionOf, type Topic } from '../../domain/topic';
import { cameFrom } from '../../cameFrom';
import { go } from '../../useRoute';
import { useStudy } from '../../useStudy';
import { OwnWork } from '../../components/OwnWork';
import { DoubtBox } from './DoubtBox';
import { NumberSession } from './NumberSession';
import { QuestionSession } from './QuestionSession';
import { SaySession } from './SaySession';
import { SessionEnd } from './SessionEnd';
import { SessionPath } from './SessionPath';

const TOO_LONG = 3600; // a step left open for over an hour says nothing about speed

// `only`: one question, opened from the paper on the first screen. Your place in the session stays where it was.
interface Props { topicId: string; topic: Topic; wanted?: string; only?: string }

export function SessionView({ topicId, topic, wanted, only }: Props) {
  const { log, record } = useStudy();
  const steps = topic.steps;
  const state = topicState(log, topicId);

  // Come back to the exact place. If there is none, start at the first step without an answer.
  const [place, setPlace] = useState<Place>(() => {
    if (only) return { step: only, gapsOnly: false, draft: newDraft() };
    const saved = readPlace(topicId);
    if (saved && (saved.step === END || steps.some((s) => s.id === saved.step))) return saved;
    return { step: steps.find((s) => !state.results[s.id])?.id ?? END, gapsOnly: false, draft: newDraft() };
  });
  useEffect(() => { if (!only) savePlace(topicId, place); }, [topicId, place, only]);

  const at = place.step === END ? steps.length : steps.findIndex((s) => s.id === place.step);
  const step = steps[at], draft = place.draft, question = step && questionOf(step);
  const entry = step && { topic: topicId, step: step.id, attempt: draft.attempt, question };

  const setDraft = (change: Partial<Draft>) => setPlace((p) => ({ ...p, draft: { ...p.draft, ...change } }));
  const goTo = (n: number, gapsOnly = false) => setPlace({ step: steps[n]?.id ?? END, gapsOnly, draft: newDraft() });

  // A link such as "Used in" can ask for one step.
  useEffect(() => {
    if (!wanted) return;
    const n = steps.findIndex((s) => s.id === wanted);
    if (n >= 0 && steps[n].id !== place.step) goTo(n);
    go(`topic/${topicId}/session`);
  }, [wanted]);

  // Opening a past question is noted, because it can never be unseen again.
  useEffect(() => {
    if (entry?.question) void record({ ...entry, kind: 'opened', id: `${draft.attempt}-opened` });
  }, [draft.attempt]);

  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [draft.attempt, draft.open, draft.idea, draft.closed]);

  // Keys: 1 to 4 or A to D pick, Enter presses the yellow button.
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|TEXTAREA/.test(tag)) return;
      if (/^(BUTTON|A|SUMMARY)$/.test(tag) && (e.key === 'Enter' || e.key === ' ')) return;
      const n = '1234'.indexOf(e.key) + 1 || (step?.k === 'pyq' ? 'abcd'.indexOf(e.key.toLowerCase()) + 1 : 0);
      const target = e.key === 'Enter' ? '.btn.go' : n ? `[data-key="${n}"]` : '';
      const button = target ? main.current?.querySelector<HTMLButtonElement>(target) : null;
      if (button) { e.preventDefault(); button.click(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  const answer: Parameters<typeof SaySession>[0]['answer'] = (a) => {
    const seconds = Math.round((Date.now() - draft.started) / 1000);
    return record({
      ...entry!, ...a, kind: 'answer',
      id: `${draft.attempt}-answer`, // one visit gives one answer, however often the button is pressed
      seen: question ? seenBefore(log, question, draft.attempt) : false,
      seconds: seconds > TOO_LONG ? null : seconds,
      mode: only ? 'paper' : place.gapsOnly ? 'gaps' : 'session',
    });
  };

  const moving = useRef(false);
  const next = async () => {
    if (moving.current) return;
    moving.current = true;
    const why = draft.why?.trim() ?? '', brokeAt = draft.brokeAt ?? null;
    const saved = !(why || brokeAt) || (await record({ ...entry!, kind: 'cause', id: `${draft.attempt}-cause`, brokeAt, why }));
    moving.current = false;
    if (!saved) return;
    if (only) { go(cameFrom().page); return; }
    // The answer just given is not in `state` yet, but only later steps matter here.
    goTo(nextStep(steps, state.results, at, place.gapsOnly), place.gapsOnly);
  };

  const shared = { topicId, topic, state, draft, setDraft, answer, next: () => void next() };
  const open = steps.filter((s) => state.results[s.id] !== 'ok');
  return (
    <div className={only ? 'session one' : 'session'}>
      {!only && <SessionPath steps={steps} results={state.results} current={step?.id} onPick={(id) => goTo(steps.findIndex((s) => s.id === id))} />}
      {/* The second click of a double click must not press the yellow button of the next screen. */}
      <main ref={main} onClickCapture={(e) => { if (e.detail > 1 && (e.target as Element).closest('.btn.go')) { e.preventDefault(); e.stopPropagation(); } }}>
        <div className="column" key={draft.attempt} ref={heading} tabIndex={-1}>
          {only && <a href={`#/${cameFrom().page}`}>{cameFrom().back}</a>}
          {!step && (
            <SessionEnd counts={countSteps(steps, state.results)} open={open} results={state.results}
              onGaps={() => goTo(steps.indexOf(open[0]), true)} onRestart={() => goTo(0)} />
          )}
          {step?.k === 'say' && <SaySession {...shared} step={step} />}
          {step?.k === 'num' && <NumberSession {...shared} step={step} />}
          {step?.k === 'pyq' && (
            <QuestionSession {...shared} step={step} nextName={only ? cameFrom().back : 'Continue'} notLearned={() => record({ ...entry!, kind: 'notLearned', id: `${draft.attempt}-notLearned` })} />
          )}
          {step && question && <OwnWork number={question} entry={entry!} level={state.understood[step.id]} answered={draft.sure !== undefined} />}
          {step && <DoubtBox saved={state.doubts[step.id] ?? ''} onSave={(text) => record({ ...entry!, kind: 'doubt', text })} />}
        </div>
      </main>
    </div>
  );
}
