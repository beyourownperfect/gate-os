import { useState } from 'react';
import { addPictureFile, countOwn } from '../data/ownPictures';
import { useStudy } from '../useStudy';

export function PicturesSection() {
  const { sync, reload } = useStudy();
  const [message, setMessage] = useState('');
  const own = countOwn().reduce((n, t) => n + t.count, 0);
  const add = async (file: File) => {
    try {
      const n = await addPictureFile(await file.text());
      await reload();
      sync.now();
      setMessage(`${n} pictures added.`);
    } catch (e) { setMessage(e instanceof Error ? e.message : 'That did not work.'); }
  };
  return (
    <>
      <p>{own ? `This device shows ${own} of your own screenshots in the notes, in the places where they explain more than a drawing.` : 'Your own screenshots are not on this device yet. Add your picture file, and the notes show them in the places where they explain more than a drawing.'}</p>
      <p>They stay on this device{sync.repo ? ' and in your private repository, which brings them to your other device' : '. If you sync, they also reach your other device through your private repository'}. They are never on the website.</p>
      <div className="row">
        <label className="btn">{own ? 'Add a newer picture file' : 'Add my picture file'}
          <input type="file" accept="application/json,.json" className="hidden-input" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void add(f); }} />
        </label>
      </div>
      <p role="status">{message}</p>
    </>
  );
}
