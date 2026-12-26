import type { CellGrid } from './topic';

// Where is cell (i, j)? Count the cells before it, then multiply by the size.
// Row by row, full rows come first. Column by column, full columns come first.
export function locate(grid: CellGrid, i: number, j: number, byColumn: boolean): { before: number; address: number } {
  const row = i - grid.r0, col = j - grid.c0;
  const before = byColumn
    ? col * grid.rows + row
    : (grid.tri ? (row * (row + 1)) / 2 : row * grid.cols) + col;
  return { before, address: grid.base + before * grid.size };
}
