// Values moving between boxes, such as disk, memory and transactions.
import { useId, useState } from 'react';
import type { Film, FilmBox } from '../../domain/topic';
import { Player, Tabs, useFrames } from './Player';
import { ScheduleTable } from './ScheduleTable';

const HALF = 74; // half the width of a box

function arrowEnds(a: FilmBox, b: FilmBox, height: number): [number, number, number, number] {
  const side = Math.sign(b.x - a.x);
  if (Math.abs(a.y - b.y) < 20) return [a.x + side * 78, a.y + height / 2, b.x - side * 78, b.y + height / 2];
  if (a.y < b.y) return [a.x, a.y + height + 3, b.x + (a.x - b.x) * 0.35, b.y - 14];
  return [a.x + (b.x - a.x) * 0.35, a.y - 14, b.x, b.y + height + 3];
}

function Box({ box: b, values, height, className }: { box: FilmBox; values: string[]; height: number; className: string }) {
  return (
    <g className={className}>
      {b.disk ? (
        <>
          <path className="box" d={`M${b.x - HALF} ${b.y}v${height}a${HALF} 12 0 0 0 ${2 * HALF} 0v-${height}`} />
          <ellipse className="box" cx={b.x} cy={b.y} rx={HALF} ry="12" />
        </>
      ) : (
        <rect className="box" x={b.x - HALF} y={b.y} width={2 * HALF} height={height} rx="8" />
      )}
      <text className="name" x={b.x} y={b.y + (b.disk ? 32 : 24)}>{b.name}</text>
      {values.map((t, i) => <text key={i} x={b.x} y={b.y + (b.disk ? 56 : 50) + i * 24}>{t}</text>)}
    </g>
  );
}

function OneFilm({ film }: { film: Film }) {
  const id = useId();
  const frames = useFrames(film.frames.length - 1);
  const f = film.frames[frames.n];
  const height = 40 + 24 * Math.max(1, film.lines ?? 1);
  const box = (name: string) => film.boxes.find((b) => b.id === name)!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = Object.entries(f.v).map(([k, v]) => `${box(k).name}: ${v.join(', ') || 'empty'}`).join('. ');

  let moving = null;
  if (f.go) {
    const [x, y, X, Y] = arrowEnds(box(f.go[0]), box(f.go[1]), height), d = `M${x} ${y}L${X} ${Y}`;
    moving = (
      <g key={frames.n}>
        <path className="arrow" d={d} markerEnd={`url(#${id})`} />
        <g className="tag" transform={calm ? `translate(${(x + X) / 2} ${(y + Y) / 2})` : undefined}>
          <rect x="-26" y="-14" width="52" height="28" rx="14" /><text y="6">{f.go[2]}</text>
          {!calm && (
            <animateMotion ref={(el) => (el as unknown as SVGAnimationElement | null)?.beginElement?.()} begin="indefinite" dur="1s" fill="freeze"
              calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" keyPoints="0;.62" path={d} />
          )}
        </g>
      </g>
    );
  }
  const drawing = (
    <svg className="film" viewBox={`0 0 ${film.w ?? 420} ${film.h ?? 300}`} role="img" aria-label={label}>
      <defs><marker id={id} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8z" /></marker></defs>
      {film.boxes.map((b) => (
        <Box key={b.id} box={b} values={f.v[b.id] ?? []} height={height}
          className={f.bad?.includes(b.id) ? 'bad' : f.off?.includes(b.id) ? 'off' : ''} />
      ))}
      {moving}
    </svg>
  );
  const ops = film.ops, now = f.i ?? -1;
  return (
    <>
      {ops ? (
        <div className="two">
          <ScheduleTable transactions={[...new Set(ops.map((o) => o.t))].sort()} rows={ops}
            rowClass={(i) => (i > now ? 'later' : i === now ? 'now' : '')} cell={(i) => ops[i].s} />
          {drawing}
        </div>
      ) : drawing}
      <p role="status" className="says">{f.w}</p>
      <Player frames={frames} />
    </>
  );
}

export function FilmPicture({ films }: { films: Film[] }) {
  const [at, setAt] = useState(0);
  return (
    <section className="touch" data-picture="film">
      <h3>Watch it happen</h3>
      <Tabs names={films.map((f) => f.name)} at={at} onPick={setAt} />
      <OneFilm key={at} film={films[at]} />
    </section>
  );
}
