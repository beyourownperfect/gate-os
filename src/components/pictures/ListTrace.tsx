// A linked list, one line of code at a time.
import { useId } from 'react';
import type { TraceFrame } from '../../domain/topic';
import { Player, useFrames } from './Player';

const STEP = 96; // distance between two nodes

function linkPath(from: number, to: number): string {
  const start = 10 + from * STEP + 47, end = 10 + to * STEP;
  if (to === from + 1) return `M${start} 87H${end - 3}`;
  const top = to === from ? 20 : 66 - 14 * Math.min(4, Math.abs(to - from));
  return `M${start} 80C${start} ${top},${end + 16} ${top},${end + 16} 67`;
}

export function ListTrace({ trace }: { trace: TraceFrame[] }) {
  const id = useId();
  const frames = useFrames(trace.length - 1);
  const f = trace[frames.n], width = f.v.length * STEP + 20;
  const names = Object.entries(f.p);
  const nulls = names.filter(([, at]) => at < 0).map(([name]) => name);
  return (
    <section className="touch" data-picture="trace">
      <h3>Run it one line at a time</h3>
      <p role="status"><code className="line">{f.t}</code></p>
      <div className="wide">
        <svg className="list" viewBox={`0 0 ${width} 170`} style={{ maxWidth: width, minWidth: Math.min(width, f.v.length * 64) }} role="img" aria-label={`List now: ${f.say}`}>
          <defs>
            {['link', 'pointer'].map((kind) => (
              <marker key={kind} id={id + kind} className={kind} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" /></marker>
            ))}
          </defs>
          {f.v.map((value, i) => {
            const x = 10 + i * STEP, here = names.filter(([, at]) => at === i).map(([name]) => name);
            return (
              <g key={i}>
                <g className={f.live[i] ? '' : 'lost'}>
                  <rect x={x} y="70" width="36" height="34" /><rect x={x + 36} y="70" width="22" height="34" />
                  <text x={x + 18} y="93">{value}</text>
                  {f.n[i] < 0 ? <text x={x + 47} y="92" className="null">N</text>
                    : <path className="link" d={linkPath(i, f.n[i])} markerEnd={`url(#${id}link)`} />}
                </g>
                {here.length > 0 && (
                  <g className="pointer"><path d={`M${x + 18} 132V109`} markerEnd={`url(#${id}pointer)`} /><text x={x + 18} y="149">{here.join(', ')}</text></g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="soft">{nulls.length > 0 && `${nulls.join(', ')} = NULL. `}{f.live.includes(false) && 'Faded nodes can no longer be reached.'}</p>
      {f.w && <p>{f.w}</p>}
      <Player frames={frames} />
    </section>
  );
}
