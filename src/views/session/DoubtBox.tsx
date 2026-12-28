import { useState } from 'react';

// A doubt is saved when you leave the box. An empty box clears it.
export function DoubtBox({ saved, onSave }: { saved: string; onSave: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState(saved);
  const [open, setOpen] = useState(Boolean(saved));
  const [done, setDone] = useState(false);
  const save = async () => {
    if (text.trim() !== saved && (await onSave(text.trim()))) setDone(true);
  };
  if (!open) return <button className="link" onClick={() => setOpen(true)}>Save a doubt for later</button>;
  return (
    <div className="doubt">
      <label>My doubt. It goes into your gap list.
        <textarea id="doubt" rows={2} autoFocus={!saved} value={text} onChange={(e) => { setText(e.target.value); setDone(false); }} onBlur={() => void save()} />
      </label>
      <div className="row"><button className="btn small" onClick={() => void save()}>Save doubt</button><span role="status">{done && 'Saved.'}</span></div>
    </div>
  );
}
