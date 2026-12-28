// A schedule as a table: one column per transaction, time runs down.
import type { ReactNode } from 'react';

interface Props {
  transactions: number[];
  rows: Array<{ t: number }>;
  rowClass?: (i: number) => string;
  cell: (i: number) => ReactNode;
}

export function ScheduleTable({ transactions, rows, rowClass, cell }: Props) {
  return (
    <table className="schedule">
      <thead><tr>{transactions.map((t) => <th key={t}>T{t}</th>)}</tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={rowClass?.(i)}>
            {transactions.map((t) => (t === r.t ? <td key={t} className="has">{cell(i)}</td> : <td key={t} />))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
