// A string of fairy lights under the menu. Tap a bulb to hear it and to switch that one off or on.
// The string is always on the page, so CSS alone can animate it both ways, and a quick second press turns it round halfway.
import { useEffect, useState } from 'react';
import { play } from './sounds';

const COLOURS = ['#ffd45c', '#ff8f7a', '#8fd9cf', '#ffb3d1', '#a9c7ff'];
const BULBS = 60; // enough for a very wide screen; the rest is cut off
const GAP = 56; // from one bulb to the next, as in study.css

// `from` is how far the switch is from the right edge, in pixels. The current runs along the string from there.
export function FairyLights({ on, from }: { on: boolean; from: number }) {
  const [tapped, setTapped] = useState<Record<number, 'out' | 'lit'>>({});
  useEffect(() => { if (!on) setTapped({}); }, [on]);
  const tap = (i: number) => {
    play('glass', i);
    setTapped((all) => ({ ...all, [i]: all[i] === 'out' ? 'lit' : 'out' }));
  };
  const start = Math.floor(from / GAP);
  const far = Math.max(start, Math.ceil(window.innerWidth / GAP) - start, 1);
  // Only decoration, so a screen reader and the Tab key skip it.
  return (
    <div className={on ? 'fairy on' : 'fairy'} aria-hidden="true" style={{ '--far': far } as React.CSSProperties}>
      {Array.from({ length: BULBS }, (_, i) => (
        <span key={i} className={`bulb ${tapped[i] ?? ''}`} data-sound="none" onClick={() => tap(i)}
          style={{
            '--glow': COLOURS[i % COLOURS.length], '--wait': `${(i % 7) * 0.45}s`, '--drop': `${[0, 5, 2][i % 3]}px`,
            '--away': Math.min(Math.abs(i - start), far), '--tilt': `${i % 2 ? 14 : -14}deg`,
          } as React.CSSProperties}>
          <svg viewBox="0 0 56 14" width="56" height="14"><path d="M0 1Q28 18 56 1" /></svg><i /><b><u /></b>
        </span>
      ))}
    </div>
  );
}
