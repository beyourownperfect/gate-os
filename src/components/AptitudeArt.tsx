// Drawings for the aptitude section. The border is itself an aptitude question: each tile turns a quarter to the right. What comes next?
import type { ReactNode } from 'react';

const TILES = 48; // enough for a wide screen; the rest is cut off
const COLOURS = ['pink', 'blue', 'sand'];

export const SeriesBorder = () => (
  <div className="series" aria-hidden="true">
    <div>
      {Array.from({ length: TILES }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" preserveAspectRatio="none" className={COLOURS[i % COLOURS.length]}><path d="M0 0H24A24 24 0 0 1 0 24Z" transform={`rotate(${(i % 4) * 90} 12 12)`} /></svg>
      ))}
    </div>
    <b>?</b>
  </div>
);

// One small drawing for each kind of aptitude: a pie chart, a word with a gap, seats round a table, and a cube.
const ART: Record<string, ReactNode> = {
  'Quantitative aptitude': <><circle cx="24" cy="24" r="16" className="fill-bg" /><path d="M24 24V8a16 16 0 0 1 13.9 24Z" className="fill" /><path d="M24 24L10.1 32" /></>,
  'Verbal aptitude': <><path d="M7 10H41V33H22L14 41V33H7Z" className="fill-bg" /><path d="M12 16H36M12 25H17M34 25H37" /><path d="M20 20.5H31V29H20Z" className="fill" /></>,
  'Analytical aptitude': <><circle cx="24" cy="24" r="9" className="fill-bg" />{[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx="24" cy="8" r="5" className={a % 120 === 60 ? 'fill' : 'fill-bg'} transform={`rotate(${a} 24 24)`} />)}</>,
  'Spatial aptitude': <><path d="M24 7L39 15.5V32.5L24 41L9 32.5V15.5Z" className="fill-bg" /><path d="M24 7L39 15.5L24 24L9 15.5Z" className="fill" /><path d="M24 24V41" /></>,
};
export const AptitudeArt = ({ line }: { line: string }) => <svg className="apart-art" viewBox="0 0 48 48" aria-hidden="true">{ART[line]}</svg>;
