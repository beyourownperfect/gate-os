// Three ways to work with a schedule: run it, swap its neighbours, or compare it with a serial order.
// Every fact shown here comes from domain/schedules.ts. This file only draws.
import { useState } from 'react';
import {
  conflicts, edges, inCycle, isSerial, opName, parseOps, permute, recovery, serial, serialOrders, swapUp, transactions,
  viewFacts, viewOrders, type Op,
} from '../../domain/schedules';
import type { ScheduleExample } from '../../domain/topic';
import { Player, Tabs, useFrames } from './Player';
import { PrecedenceGraph } from './PrecedenceGraph';
import { ScheduleTable } from './ScheduleTable';

const cellText = (o: Op) => (o.k === 'c' ? 'commit' : o.k === 'a' ? 'abort' : `${o.k}(${o.x})`);
const orderText = (order: number[]) => order.map((t) => `T${t}`).join(', ');
const orderList = (orders: number[][]) => orders.map(orderText).join(' or ');

// Run it and build the precedence graph, one operation at a time.
function BuildGraph({ ops }: { ops: Op[] }) {
  const frames = useFrames(ops.length), n = frames.n;
  const seen = ops.slice(0, n), ts = transactions(ops), arrows = edges(seen);
  const fresh = conflicts(seen).filter(([, later]) => later === n - 1);
  let verdict = 'Before each step, say which earlier operations it conflicts with.';
  if (inCycle(arrows).size) verdict = 'There is a cycle, so it is not conflict serializable.';
  else if (n === ops.length) verdict = `No cycle, so it is conflict serializable. Serial order: ${orderList(serialOrders(ops))}.`;
  else if (n) verdict = arrows.length ? 'No cycle so far.' : 'No arrow so far.';
  return (
    <>
      <div className="two">
        <ScheduleTable transactions={ts} rows={ops} cell={(i) => (i < n ? cellText(ops[i]) : '')}
          rowClass={(i) => (i >= n ? 'later' : i === n - 1 ? 'now' : fresh.some(([a]) => a === i) ? 'hit' : '')} />
        <PrecedenceGraph transactions={ts} edges={arrows} />
      </div>
      <div role="status" className="says">
        {fresh.map(([a, b]) => (
          <p key={a}><strong>{opName(ops[a])}</strong> came before <strong>{opName(ops[b])}</strong>, so T{ops[a].t} → T{ops[b].t}.</p>
        ))}
        {n > 0 && fresh.length === 0 && <p>{opName(ops[n - 1])} conflicts with nothing above it.</p>}
        <p><strong>{verdict}</strong></p>
      </div>
      <Player frames={frames} />
    </>
  );
}

function Judgement({ yes, name, why }: { yes: boolean; name: string; why: string }) {
  return (
    <p className="judge">
      <strong className={yes ? 'yes' : 'no'}>{yes ? 'Yes' : 'No'}</strong>
      <span><strong>{name}</strong><br />{why}</span>
    </p>
  );
}

// Run it and watch for dirty reads.
function WatchReads({ ops }: { ops: Op[] }) {
  const frames = useFrames(ops.length), n = frames.n;
  const all = recovery(ops);
  const now = recovery(ops.slice(0, n)).reads.find((r) => r.dirty && r.at === n - 1);
  return (
    <>
      <div className="two">
        <ScheduleTable transactions={transactions(ops)} rows={ops} cell={(i) => (i < n ? cellText(ops[i]) : '')}
          rowClass={(i) => (i >= n ? 'later' : i === n - 1 ? 'now' : '')} />
        <div>
          {n === ops.length ? (
            <>
              <Judgement yes={all.recoverable} name="Recoverable" why={all.why.recoverable} />
              <Judgement yes={all.cascadeless} name="Cascadeless" why={all.why.cascadeless} />
              <Judgement yes={all.strict} name="Strict" why={all.why.strict} />
            </>
          ) : <p>Say it before the end: is it recoverable, cascadeless, strict?</p>}
        </div>
      </div>
      <p role="status" className="says">
        {now ? `Dirty read: T${now.reader} reads ${now.x} from T${now.writer}, which has not committed.`
          : n ? `${opName(ops[n - 1])}.` : 'Press Next.'}
      </p>
      <Player frames={frames} />
    </>
  );
}

export function RunSchedule({ examples }: { examples: ScheduleExample[] }) {
  const [at, setAt] = useState(0);
  const ops = parseOps(examples[at].ops), aborts = Boolean(examples[at].rec);
  return (
    <section className="touch" data-picture="sched">
      <h3>{aborts ? 'Run the schedule and watch for dirty reads' : 'Build the precedence graph'}</h3>
      <Tabs names={examples.map((e) => e.name)} at={at} onPick={setAt} />
      {aborts ? <WatchReads key={at} ops={ops} /> : <BuildGraph key={at} ops={ops} />}
    </section>
  );
}

// Move operations up by hand. Only neighbours that do not conflict may swap.
export function SwapNeighbours({ example }: { example: ScheduleExample }) {
  const start = parseOps(example.ops);
  const [now, setNow] = useState({ ops: start, say: 'Tap an operation to move it up by one place.' });
  const ts = transactions(start);
  return (
    <section className="touch" data-picture="swap">
      <h3>Swap neighbours yourself</h3>
      <p>{example.goal}</p>
      <div className="two">
        <ScheduleTable transactions={ts} rows={now.ops} cell={(i) => (
          <button onClick={() => setNow(swapUp(now.ops, i))} aria-label={`Move ${opName(now.ops[i])} up`}>{cellText(now.ops[i])} ↑</button>
        )} />
        <PrecedenceGraph transactions={ts} edges={edges(now.ops)} />
      </div>
      <p role="status" className="says">{now.say} {isSerial(now.ops) && <strong>This is now a serial schedule.</strong>}</p>
      <div className="row"><button className="btn small" onClick={() => setNow({ ops: start, say: 'Tap an operation to move it up by one place.' })}>Start again</button></div>
    </section>
  );
}

// View equivalence: compare every read and the final writes with one serial order.
export function CompareSerial({ examples }: { examples: ScheduleExample[] }) {
  const [at, setAt] = useState(0);
  const [pick, setPick] = useState(0);
  const ops = parseOps(examples[at].ops), ts = transactions(ops), orders = permute(ts), order = orders[pick];
  const mine = viewFacts(ops), other = viewFacts(serial(ops, order)), good = viewOrders(ops);
  const same = Object.keys(mine).every((k) => mine[k] === other[k]);
  return (
    <section className="touch" data-picture="vs">
      <h3>Compare it with a serial order</h3>
      <Tabs names={examples.map((e) => e.name)} at={at} onPick={(i) => { setAt(i); setPick(0); }} />
      <Tabs names={orders.map(orderText)} at={pick} onPick={setPick} />
      <div className="two">
        <ScheduleTable transactions={ts} rows={ops} cell={(i) => cellText(ops[i])} />
        <table className="compare">
          <thead><tr><th /><th>Schedule</th><th>{orderText(order)}</th></tr></thead>
          <tbody>
            {Object.keys(mine).map((k) => (
              <tr key={k} className={mine[k] === other[k] ? '' : 'no'}><td>{k}</td><td>{mine[k]}</td><td>{other[k]}{mine[k] === other[k] ? '' : ' ✗'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p role="status" className="says">
        <strong>{same ? 'All rows match, so it is view equivalent to this order.' : 'A row differs, so it is not view equivalent to this order.'}</strong>{' '}
        {good.length ? `The schedule is view serializable: ${orderList(good)}.` : 'No order matches in every row, so it is not view serializable.'}
      </p>
    </section>
  );
}
