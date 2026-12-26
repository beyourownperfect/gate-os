// A string of fairy lights under the menu. Tap a bulb to hear it and to switch that one off or on.
import { useState } from 'react';
import { play } from './sounds';

const COLOURS = ['#ffd45c', '#ff8f7a', '#8fd9cf', '#ffb3d1', '#a9c7ff'];
const BULBS = 60; // enough for a very wide screen; the rest is cut off

export function FairyLights() {
  const [out, setOut] = useState<number[]>([]);
  const tap = (i: number) => {
    play('glass', i);
    setOut((all) => (all.includes(i) ? all.filter((x) => x !== i) : [...all, i]));
  };
  // Only decoration, so a screen reader and the Tab key skip it.
  return (
    <div className="fairy" aria-hidden="true">
      {Array.from({ length: BULBS }, (_, i) => (
        <span key={i} className={out.includes(i) ? 'bulb out' : 'bulb'} data-sound="none" onClick={() => tap(i)}
          style={{ '--glow': COLOURS[i % COLOURS.length], '--wait': `${(i % 7) * 0.45}s`, '--drop': `${[0, 5, 2][i % 3]}px` } as React.CSSProperties}>
          <svg viewBox="0 0 56 14" width="56" height="14"><path d="M0 1Q28 18 56 1" /></svg><i /><b />
        </span>
      ))}
    </div>
  );
}
