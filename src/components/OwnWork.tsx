// What you add to a past question yourself: how well you understood it, and pictures of your own solution.
import { useEffect, useState } from 'react';
import { keepSolutions, loadOwnPictures, solutionsOf, type Pictures } from '../data/ownPictures';
import { UNDERSTOOD } from '../domain/log';
import { useStudy, type NewEntry } from '../useStudy';

const WIDEST = 1400; // pixels. Enough to read a full page, and small enough to sync

// Every picture is made smaller and saved again, so that only a picture can get in.
async function shrink(file: Blob): Promise<string> {
  const picture = await createImageBitmap(file).catch(() => { throw new Error('This file is not a picture that your browser can open.'); });
  const scale = Math.min(1, WIDEST / picture.width), canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const paint = canvas.getContext('2d')!;
  paint.fillStyle = '#fff'; // a see-through picture would be unreadable on the dark page
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.85);
}

function MySolution({ number }: { number: string }) {
  const { sync } = useStudy();
  const [pictures, setPictures] = useState<Pictures>(() => solutionsOf(number));
  const [open, setOpen] = useState(false);
  const [removed, setRemoved] = useState<Pictures | null>(null); // what the last removal can bring back
  const [message, setMessage] = useState('');
  useEffect(() => { void loadOwnPictures().then(() => setPictures(solutionsOf(number))); }, [number, sync.lastAt]);

  const save = async (next: Pictures, said: string) => {
    try { await keepSolutions(number, next); setPictures(next); setMessage(said); sync.now(); return true; }
    catch { setMessage('This was not saved. Your browser has no room, or it blocks storage.'); return false; }
  };
  const add = async (files: Iterable<File>) => {
    const next = { ...solutionsOf(number) };
    let n = 0;
    try { for (const f of files) next[`${Date.now().toString(36)}${n++}`] = await shrink(f); } catch (e) { setMessage((e as Error).message); return; }
    if (n && (await save(next, n === 1 ? 'Picture saved.' : `${n} pictures saved.`))) setRemoved(null);
  };
  const remove = async (name: string) => {
    const before = solutionsOf(number), { [name]: _, ...rest } = before;
    if (await save(rest, 'Removed.')) setRemoved(before);
  };
  // While this part is open, Ctrl+V adds a copied screenshot.
  useEffect(() => {
    if (!open) return;
    const paste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
      if (files.length) { e.preventDefault(); void add(files); }
    };
    document.addEventListener('paste', paste);
    return () => document.removeEventListener('paste', paste);
  }, [open, number]);

  const names = Object.keys(pictures);
  return (
    <details className="fold" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{names.length ? `My solution (${names.length})` : 'Add my own solution'}</summary>
      <div className="my-solution" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void add(e.dataTransfer.files); }}>
        {names.map((name, i) => (
          <figure key={name}><img src={pictures[name]} alt={`My solution, picture ${i + 1}`} /><button className="link" onClick={() => void remove(name)}>Remove</button></figure>
        ))}
        <p>Copy a screenshot and press Ctrl+V, drop it here, or choose a file.</p>
        <div className="row">
          <label className="btn small">Choose a picture
            <input type="file" accept="image/*" multiple className="hidden-input" onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ''; void add(files); }} />
          </label>
          {removed && <button className="link" onClick={() => void save(removed, 'It is back.').then(() => setRemoved(null))}>Undo</button>}
          <span role="status">{message}</span>
        </div>
        <p className="soft">Only you can see it. It stays on this device{sync.repo ? ' and in your private repository' : ''}, and goes into your backup.</p>
      </div>
    </details>
  );
}

type Entry = Pick<Extract<NewEntry, { kind: 'understood' }>, 'topic' | 'step' | 'attempt' | 'question'>;
interface Props { number: string; entry: Entry; level?: number; answered: boolean }

export function OwnWork({ number, entry, level, answered }: Props) {
  const { record } = useStudy();
  return (
    <>
      {(answered || level !== undefined) && (
        <section className="understood">
          <h2>How well do you understand it?</h2>
          <div className="row" role="group" aria-label="How well do you understand it?">
            {UNDERSTOOD.map((name, i) => <button key={name} className="btn small" aria-pressed={level === i} onClick={() => void record({ ...entry, kind: 'understood', level: i })}>{name}</button>)}
          </div>
          {level !== undefined && level > 0 && <p className="soft">It is in My gaps now, until you choose "{UNDERSTOOD[0]}".</p>}
        </section>
      )}
      <MySolution key={number} number={number} />
    </>
  );
}
