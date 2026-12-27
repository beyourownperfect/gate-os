import { asList, type SayStep } from '../domain/topic';
import { pictureUrl } from '../data/topics';

export const Paragraphs = ({ lines }: { lines: string[] }) => <>{lines.map((t, i) => <p key={i}>{t}</p>)}</>;

export const TAG = {
  yours: 'From your notes',
  drafted: 'Not from your notes',
  part: 'Partly from your notes',
};

// Screenshots can be small. They are shown up to 1.7 times as large, so that the handwriting is easy to read.
const enlarge = (img: HTMLImageElement) => { if (img.naturalWidth < 520) img.style.width = `min(100%, ${Math.min(520, Math.round(img.naturalWidth * 1.7))}px)`; };

// The note for one idea: drawings, text, code and corrections.
export function NoteBody({ topic, step: s }: { topic: string; step: SayStep }) {
  return (
    <>
      {s.img.map((name) => (
        <figure key={name} className="drawing">
          {s.cap?.[name] && <figcaption>{s.cap[name]}</figcaption>}
          <img src={pictureUrl(topic, name)} alt={`Drawing for: ${s.q}`} onLoad={(e) => enlarge(e.currentTarget)} />
        </figure>
      ))}
      <Paragraphs lines={s.text} />
      {s.code && <pre>{s.code}</pre>}
      {asList(s.fix).map((t, i) => <p key={i} className="fix"><strong>Corrected:</strong> {t}</p>)}
    </>
  );
}
