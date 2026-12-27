// One past question from a paper, with its official answer, and a full solution if there is one.
import { useEffect, useState } from 'react';
import { OwnWork } from '../components/OwnWork';
import { NumberAnswer } from '../components/NumberAnswer';
import { loadQuestions, loadSolution, questionPicture } from '../data/topics';
import { seenBefore, topicState } from '../domain/log';
import { isRight, keyText, PAPERS, type OfficialQuestion } from '../domain/officialAnswer';
import { asList, LETTERS, type PastQuestionStep } from '../domain/topic';
import { play } from '../fun/sounds';
import { cameFrom } from '../cameFrom';
import { go } from '../useRoute';
import { useStudy } from '../useStudy';
import { DoubtBox } from './session/DoubtBox';
import { Solution } from './session/Solution';

const TOO_LONG = 3600; // a question left open for over an hour says nothing about speed

export function QuestionView({ number }: { number: string }) {
  const [question, setQuestion] = useState<OfficialQuestion | null>();
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadQuestions().then((all) => setQuestion(all[number] ?? null)).catch(() => setFailed(true)); }, [number]);
  if (question) return <Question number={number} question={question} />;
  return (
    <main className="page">
      <p>{failed ? 'This question did not load. Check your connection and reload the page.' : question === null ? 'This question is not in GateOS.' : 'Loading the question…'}</p>
      <a href={`#/${cameFrom().page}`}>{cameFrom().back}</a>
    </main>
  );
}

function Question({ number, question: q }: { number: string; question: OfficialQuestion }) {
  const { log, record } = useStudy();
  const [visit] = useState(() => ({ attempt: crypto.randomUUID(), started: Date.now() }));
  const [picked, setPicked] = useState<number[]>([]);
  const [value, setValue] = useState<number>();
  const [sure, setSure] = useState<boolean>();
  const [why, setWhy] = useState('');
  const [solution, setSolution] = useState<PastQuestionStep | null>(null);
  const [variation, setVariation] = useState<number>();
  useEffect(() => { loadSolution(number).then(setSolution).catch(() => undefined); }, [number]);
  const mine = topicState(log, PAPERS);
  const entry = { topic: PAPERS, step: number, attempt: visit.attempt, question: number };
  // Opening a past question is noted, because it can never be unseen again.
  useEffect(() => {
    window.scrollTo(0, 0);
    void record({ ...entry, kind: 'opened', id: `${visit.attempt}-opened` });
  }, []);

  const options = q.kind === 'one' || q.kind === 'many' || q.kind === 'all', key = 'a' in q ? q.a : [];
  const answered = sure !== undefined, answer = options ? picked : value, right = answer !== undefined && isRight(q, answer);
  const pick = (i: number) => !answered && setPicked(q.kind !== 'many' ? [i] : picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i].sort());
  const commit = async (isSure: boolean) => {
    const seconds = Math.round((Date.now() - visit.started) / 1000);
    const saved = await record({
      ...entry, kind: 'answer', id: `${visit.attempt}-answer`, answer: answer!, right, sure: isSure, helped: false,
      seen: seenBefore(log, number, visit.attempt), seconds: seconds > TOO_LONG ? null : seconds, mode: 'paper',
    });
    if (saved) { play(right ? 'right' : 'wrong'); setSure(isSure); }
  };
  const leave = async () => {
    if (!why.trim() || (await record({ ...entry, kind: 'cause', id: `${visit.attempt}-cause`, brokeAt: null, why: why.trim() }))) go(cameFrom().page);
  };
  let head = `${sure ? 'You were sure, but the answer is' : 'The answer is'} ${keyText(q)}`;
  if (right) head = sure ? 'Correct, and you were sure' : 'Correct, but you were not sure';

  return (
    <div className="session one">
      <main>
        <div className="column">
          <a href={`#/${cameFrom().page}`}>{cameFrom().back}</a>
          <span className="kind">Past question</span>
          <h1 className="ref">{q.ref}</h1>
          <p className="soft turn">Swipe the question sideways to read it, or turn your phone.</p>
          <div className="question-scroll" tabIndex={0} role="group" aria-label="The question">
            <img className="question" src={questionPicture(number)} width={q.w} height={q.h} alt={`${q.ref}. The question is a picture. Its text is on GATE Overflow.`} />
          </div>
          {options ? (
            <>
              {q.kind === 'many' && !answered && <p><strong>One or more options are correct. Pick all of them.</strong></p>}
              <div className="options letters">
                {[...LETTERS].map((letter, i) => (
                  <button key={letter} className={`btn ${answered && key.includes(i) ? 'right' : picked.includes(i) ? 'picked' : ''}`} aria-label={`Option ${letter}`} aria-pressed={picked.includes(i)} onClick={() => pick(i)}>{letter}</button>
                ))}
              </div>
            </>
          ) : value === undefined ? <NumberAnswer main onAnswer={setValue} /> : <p className="big">Your answer: <strong>{value}</strong></p>}
          {!answered && (options ? picked.length > 0 : value !== undefined) && (
            <>
              <h2>How sure are you?</h2>
              <div className="row">
                <button className="btn go" data-sound="none" onClick={() => void commit(true)}>I'm sure</button>
                <button className="btn" data-sound="none" onClick={() => void commit(false)}>Not sure</button>
                {!options && <button className="link" onClick={() => setValue(undefined)}>Change my number</button>}
              </div>
            </>
          )}
          {answered && (
            <>
              <div className="note" role="status">
                <h2>{head}</h2>
                {right && q.kind !== 'all' && !options && <p>The official answer is {keyText(q)}.</p>}
                {solution ? <ol className="steps">{solution.steps.map((t, i) => <li key={i}><p>{t}</p></li>)}</ol> : <p>That is the official answer. <a href={`https://gateoverflow.in/${number}`} target="_blank" rel="noopener">Read the solutions on GATE Overflow</a></p>}
              </div>
              {solution && <Solution step={solution} right={right} mine={asList(answer)} variation={variation} onVariation={setVariation}>{null}</Solution>}
              {!right && <label>Why did I get it wrong? It goes into your gap list.<textarea id="why" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} /></label>}
              <button className="btn go" onClick={() => void leave()}>{cameFrom().back}</button>
            </>
          )}
          <OwnWork number={number} entry={entry} level={mine.understood[number]} answered={answered} />
          <DoubtBox saved={mine.doubts[number] ?? ''} onSave={(text) => record({ ...entry, kind: 'doubt', text })} />
        </div>
      </main>
    </div>
  );
}
