// Memory cells you can touch: pick one and see what is counted before it.
import { useState } from 'react';
import { locate } from '../../domain/cells';
import type { CellGrid } from '../../domain/topic';

export function CellPicture({ grid: g }: { grid: CellGrid }) {
  const [[i, j], setCell] = useState(g.sel);
  const [byColumn, setByColumn] = useState(g.order === 'col');
  const chosen = locate(g, i, j, byColumn);

  const cells = Array.from({ length: g.rows * g.cols }, (_, k) => {
    const row = Math.floor(k / g.cols), col = k % g.cols, I = row + g.r0, J = col + g.c0;
    const before = locate(g, I, J, byColumn).before, me = I === i && J === j, name = g.one ? `${J}` : `${I},${J}`;
    if (g.tri && col > row) return <span key={k} />;
    const text = g.val === 'seq' ? before + 1 : g.val === 'ten' ? 10 * row + col : name;
    const crowded = g.cols > 12 && !g.one && !me;
    return (
      <button key={k} className={me ? 'me' : before < chosen.before ? 'before' : ''} aria-label={`Cell ${name}`} onClick={() => setCell([I, J])}>
        {crowded ? '' : text}
      </button>
    );
  });

  let result = `Address = ${g.base} + ${chosen.before} × ${g.size} = ${chosen.address}.`;
  if (g.val === 'ten') result = `It holds ${10 * i + j}.`;
  else if (g.tri) result = `Its position is ${chosen.before}.`;
  return (
    <section className="touch" data-picture="cells">
      <h3>Touch any cell</h3>
      {g.order && (
        <div className="row">
          <button className="btn small" aria-pressed={!byColumn} onClick={() => setByColumn(false)}>Row by row</button>
          <button className="btn small" aria-pressed={byColumn} onClick={() => setByColumn(true)}>Column by column</button>
        </div>
      )}
      <p className="soft">Green cells come before it in memory{g.val ? '. The numbers are the values stored' : ''}.</p>
      <div className="cells" style={{ gridTemplateColumns: `repeat(${g.cols}, minmax(0, 1fr))` }}>{cells}</div>
      <p role="status"><strong>{g.one ? `Index ${j}` : `Row ${i}, column ${j}`}:</strong> {chosen.before} cells come before it. {result}</p>
    </section>
  );
}
