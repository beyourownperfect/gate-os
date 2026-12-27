import type { ReactNode } from 'react';

// How much a topic matters: a bar, with its number at the end. It has no track behind it, or it would look like progress.
// The longest bar takes 70% of the row, so the number always fits.
export function Weight({ value, most, children }: { value: number; most: number; children: ReactNode }) {
  return <span className="weight"><i style={{ width: `${(value / most) * 70}%` }} /><b>{children}</b></span>;
}
