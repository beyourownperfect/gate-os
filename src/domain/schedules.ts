// Rules about database schedules. Used by the moving pictures of the transactions topic.
// "r1(x) w2(x) c1" is a list of operations: read, write, commit or abort, then the transaction, then the item.

export interface Op { k: string; t: number; x?: string }
export type Edge = [from: number, to: number];

export function parseOps(text: string): Op[] {
  return [...text.matchAll(/([rwca])(\d)(?:\((\w+)\))?/gi)].map((m) => ({ k: m[1].toLowerCase(), t: +m[2], x: m[3] }));
}
export const writeOps = (ops: Op[]): string => ops.map((o) => `${o.k}${o.t}${o.x ? `(${o.x})` : ''}`).join(' ');

export function opName(o: Op): string {
  if (o.x) return `${o.k}${o.t}(${o.x})`;
  return `${o.k === 'c' ? 'commit' : 'abort'} of T${o.t}`;
}

// Two operations conflict if the transactions differ, the item is the same, and at least one writes.
export function conflict(a: Op, b: Op): boolean {
  return a.t !== b.t && !!a.x && a.x === b.x && (a.k === 'w' || b.k === 'w');
}

// Every conflicting pair, as positions [earlier, later].
export function conflicts(ops: Op[]): Edge[] {
  return ops.flatMap((b, j) => ops.slice(0, j).flatMap((a, i): Edge[] => (conflict(a, b) ? [[i, j]] : [])));
}

// The arrows of the precedence graph, each one once.
export function edges(ops: Op[]): Edge[] {
  const names = new Set(conflicts(ops).map(([i, j]) => `${ops[i].t}-${ops[j].t}`));
  return [...names].sort().map((e) => e.split('-').map(Number) as Edge);
}

// The arrows that lie on a cycle: from the end of the arrow you can get back to its start.
export function inCycle(list: Edge[]): Set<string> {
  const reach = (from: number, to: number, seen: number[] = []): boolean =>
    from === to || list.some(([a, b]) => a === from && !seen.includes(b) && reach(b, to, [...seen, b]));
  return new Set(list.filter(([a, b]) => reach(b, a)).map((e) => e.join('-')));
}

export function permute<T>(list: T[]): T[][] {
  if (list.length < 2) return [list];
  return list.flatMap((x, i) => permute([...list.slice(0, i), ...list.slice(i + 1)]).map((p) => [x, ...p]));
}

export const transactions = (ops: Op[]): number[] => [...new Set(ops.map((o) => o.t))].sort();

// Every serial order that respects all arrows. No order means the schedule is not conflict serializable.
export function serialOrders(ops: Op[]): number[][] {
  const arrows = edges(ops);
  return permute(transactions(ops)).filter((p) => arrows.every(([a, b]) => p.indexOf(a) < p.indexOf(b)));
}

export const serial = (ops: Op[], order: number[]): Op[] => order.flatMap((t) => ops.filter((o) => o.t === t));

// Serial: once another transaction starts, the earlier one never comes back.
export function isSerial(ops: Op[]): boolean {
  return ops.every((o, i) => i === 0 || o.t === ops[i - 1].t || !ops.slice(0, i).some((p) => p.t === o.t));
}

// Move one operation up by one place, if that keeps the schedule conflict equivalent.
export function swapUp(ops: Op[], i: number): { ops: Op[]; say: string } {
  if (i === 0) return { ops, say: 'It is already first.' };
  const a = ops[i - 1], b = ops[i], pair = `${opName(a)} and ${opName(b)}`;
  if (a.t === b.t) return { ops, say: `${pair} belong to the same transaction. Their order is fixed.` };
  if (conflict(a, b)) return { ops, say: `${pair} conflict. You may not swap them.` };
  const next = [...ops];
  next[i - 1] = b;
  next[i] = a;
  return { ops: next, say: `Swapped ${pair}. They do not conflict, so the schedule is still conflict equivalent.` };
}

// What view equivalence compares: where each read gets its value, and who writes each item last.
export function viewFacts(ops: Op[]): Record<string, string> {
  const lastWrite: Record<string, number> = {}, count: Record<string, number> = {}, facts: Record<string, string> = {};
  const from = (t?: number) => (t ? `T${t}` : 'the start');
  const reads: Array<[name: string, nth: number, value: string]> = [];
  for (const o of ops) {
    if (o.k === 'w') lastWrite[o.x!] = o.t;
    if (o.k !== 'r') continue;
    const name = `r${o.t}(${o.x})`;
    count[name] = (count[name] || 0) + 1;
    reads.push([name, count[name], from(lastWrite[o.x!])]);
  }
  reads.sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]);
  for (const [name, n, v] of reads) facts[`${name}${count[name] > 1 ? `, read ${n},` : ''} reads from`] = v;
  for (const x of Object.keys(lastWrite).sort()) facts[`last write of ${x}`] = from(lastWrite[x]);
  return facts;
}

export function viewOrders(ops: Op[]): number[][] {
  const text = (o: Op[]) => JSON.stringify(viewFacts(o));
  return permute(transactions(ops)).filter((p) => text(serial(ops, p)) === text(ops));
}

export interface DirtyRead { reader: number; writer: number; x: string; at: number; dirty: boolean }

// Aborts. A read is dirty if the writer has not ended yet.
export function recovery(ops: Op[]) {
  const end = (t: number, before: number) => ops.findIndex((o, i) => o.t === t && 'ca'.includes(o.k) && i < before);
  const aborted = (t: number, before: number) => { const e = end(t, before); return e >= 0 && ops[e].k === 'a'; };
  const reads = ops.flatMap((o, at): DirtyRead[] => {
    if (o.k !== 'r') return [];
    const w = ops.slice(0, at).filter((p) => p.k === 'w' && p.x === o.x && !aborted(p.t, at)).pop();
    return w && w.t !== o.t ? [{ reader: o.t, writer: w.t, x: o.x!, at, dirty: end(w.t, at) < 0 }] : [];
  });
  const commit = (t: number) => { const i = ops.findIndex((o) => o.t === t && o.k === 'c'); return i < 0 ? Infinity : i; };
  const early = reads.find((r) => commit(r.reader) < commit(r.writer));
  const dirty = reads.find((r) => r.dirty);

  // Strict: nobody touches a written item before its writer has ended.
  let touch: [Op, Op] | undefined;
  ops.forEach((w, i) => {
    if (w.k !== 'w') return;
    ops.forEach((o, j) => {
      if (!touch && j > i && o.x === w.x && o.t !== w.t && end(w.t, j) < 0) touch = [w, o];
    });
  });

  return {
    reads, recoverable: !early, cascadeless: !dirty, strict: !touch,
    why: {
      recoverable: early ? `T${early.reader} read ${early.x} from T${early.writer}, but committed first.`
        : dirty ? 'No reader commits before the transaction it read from.' : 'There is no dirty read.',
      cascadeless: dirty ? `T${dirty.reader} read ${dirty.x} before T${dirty.writer} ended.` : 'There is no dirty read.',
      strict: touch
        ? `T${touch[1].t} ${touch[1].k === 'r' ? 'read' : 'wrote'} ${touch[0].x} before T${touch[0].t}, which wrote it, had ended.`
        : 'Nobody touched a written item before its writer ended.',
    },
  };
}
