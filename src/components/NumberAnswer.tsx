import { useState } from 'react';

export function NumberAnswer({ onAnswer, main }: { onAnswer: (n: number) => void; main?: boolean }) {
  const [text, setText] = useState('');
  return (
    <form className="row" onSubmit={(e) => {
      e.preventDefault();
      const n = Number(text);
      if (text.trim() !== '' && !Number.isNaN(n)) onAnswer(n);
    }}>
      <label className="number">Your answer
        <input inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button data-sound="pencil" className={main ? 'btn go' : 'btn'}>Check</button>
    </form>
  );
}
