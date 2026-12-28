// Back, Next and Play for any picture that is a list of frames.
import { useEffect, useState } from 'react';

const FRAME_MS = 1900;

export function useFrames(last: number) {
  const [n, setN] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (n >= last) { setPlaying(false); return; }
    const timer = setTimeout(() => setN(n + 1), FRAME_MS);
    return () => clearTimeout(timer);
  }, [playing, n, last]);
  return {
    n, last, playing,
    go: (to: number) => { setPlaying(false); setN(Math.max(0, Math.min(last, to))); },
    toggle: () => { if (!playing && n >= last) setN(0); setPlaying(!playing); },
  };
}
export type Frames = ReturnType<typeof useFrames>;

export function Player({ frames: f }: { frames: Frames }) {
  return (
    <div className="row play">
      <button className="btn small" onClick={() => f.go(f.n - 1)} disabled={f.n === 0}>Back</button>
      <button className="btn small" onClick={() => f.go(f.n + 1)} disabled={f.n >= f.last}>Next</button>
      {f.last > 1 && (
        <button className="btn small" onClick={f.toggle}>{f.playing ? 'Pause' : f.n >= f.last ? 'Play again' : 'Play'}</button>
      )}
      <span className="soft">{f.n} of {f.last}</span>
    </div>
  );
}

export function Tabs({ names, at, onPick }: { names: string[]; at: number; onPick: (i: number) => void }) {
  if (names.length < 2) return null;
  return (
    <div className="row">
      {names.map((name, i) => (
        <button key={i} className="btn small" aria-pressed={i === at} onClick={() => onPick(i)}>{name}</button>
      ))}
    </div>
  );
}
