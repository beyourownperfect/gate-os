import { asList, type SayStep } from '../domain/topic';
import { pictureUrl } from '../data/topics';

export const Paragraphs = ({ lines }: { lines: string[] }) => <>{lines.map((t, i) => <p key={i}>{t}</p>)}</>;

export const TAG = {
  yours: 'From your notes',
  drafted: 'Drafted by Claude, please check',
  part: 'From your notes, with parts drafted by Claude',
};

// The note for one idea: drawings, text, code and corrections.
export function NoteBody({ topic, step: s }: { topic: string; step: SayStep }) {
  return (
    <>
      {s.img.map((name) => (
        <figure key={name} className="drawing">
          {s.cap?.[name] && <figcaption>{s.cap[name]}</figcaption>}
          <img src={pictureUrl(topic, name)} alt={`Drawing for: ${s.q}`} />
        </figure>
      ))}
      <Paragraphs lines={s.text} />
      {s.code && <pre>{s.code}</pre>}
      {asList(s.fix).map((t, i) => <p key={i} className="fix"><strong>Corrected:</strong> {t}</p>)}
    </>
  );
}
