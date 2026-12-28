import { useId } from 'react';
import { inCycle, type Edge } from '../../domain/schedules';

type Point = [number, number];

export function PrecedenceGraph({ transactions: ts, edges }: { transactions: number[]; edges: Edge[] }) {
  const id = useId();
  const cycle = inCycle(edges);
  const two = ts.length === 2, radius = two ? 78 : 88;
  // Two circles lie side by side. Three or more stand on a ring, the first on top.
  const at = (t: number): Point => {
    const i = ts.indexOf(t);
    const angle = two ? Math.PI * (1 - i) : -Math.PI / 2 + (i * 2 * Math.PI) / ts.length;
    return [140 + radius * Math.cos(angle), 120 + radius * Math.sin(angle)];
  };
  // A bent arrow, so that T1 → T2 and T2 → T1 do not lie on top of each other.
  const arrow = ([a, b]: Edge): string => {
    const [x, y] = at(a), [X, Y] = at(b), d = Math.hypot(X - x, Y - y);
    const bend: Point = [(x + X) / 2 - ((Y - y) / d) * 22, (y + Y) / 2 + ((X - x) / d) * 22];
    const rim = (p: Point): string => {
      const e = Math.hypot(bend[0] - p[0], bend[1] - p[1]);
      return `${p[0] + ((bend[0] - p[0]) / e) * 25},${p[1] + ((bend[1] - p[1]) / e) * 25}`;
    };
    return `M${rim([x, y])}Q${bend} ${rim([X, Y])}`;
  };
  const says = edges.map(([a, b]) => `T${a} before T${b}`).join(', ') || 'No arrows';
  return (
    <svg className="graph" viewBox="0 0 280 240" role="img" aria-label={`Precedence graph. ${says}`}>
      <defs>
        {['plain', 'cycle'].map((kind) => (
          <marker key={kind} id={id + kind} className={kind} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M0 0L8 4L0 8z" />
          </marker>
        ))}
      </defs>
      {edges.map((e) => {
        const kind = cycle.has(e.join('-')) ? 'cycle' : 'plain';
        return <path key={e.join('-')} className={`arrow ${kind}`} d={arrow(e)} markerEnd={`url(#${id}${kind})`} />;
      })}
      {ts.map((t) => {
        const [x, y] = at(t);
        return <g key={t}><circle cx={x} cy={y} r="21" /><text x={x} y={y + 6}>T{t}</text></g>;
      })}
    </svg>
  );
}
