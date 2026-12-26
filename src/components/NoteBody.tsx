import { asList, type QuestionText, type SayStep } from '../domain/topic';

export const Paragraphs = ({ lines }: { lines: string[] }) => <>{lines.map((t, i) => <p key={i}>{t}</p>)}</>;

// A question as text and code.
export const Ask = ({ lines }: { lines: QuestionText }) => (
  <>{lines.map((t, i) => (Array.isArray(t) ? <p key={i} className="code">{t[0]}</p> : <p key={i}>{t}</p>))}</>
);

export const TAG = {
  yours: 'From your notes',
  drafted: 'Drafted by Claude, please check',
  part: 'From your notes, with parts drafted by Claude',
};

// The note for one idea: text, code and corrections.
export function NoteBody({ step: s }: { step: SayStep }) {
  return (
    <>
      <Paragraphs lines={s.text} />
      {s.code && <pre>{s.code}</pre>}
      {asList(s.fix).map((t, i) => <p key={i} className="fix"><strong>Corrected:</strong> {t}</p>)}
    </>
  );
}
