// Every picture that a step has.
import type { Figure, PictureFields } from '../../domain/topic';
import { CellPicture } from './CellPicture';
import { FilmPicture } from './FilmPicture';
import { ListTrace } from './ListTrace';
import { CompareSerial, RunSchedule, SwapNeighbours } from './SchedulePictures';

// The drawings are SVG text inside our own topic files, checked by tools/check_topics.py.
export const Figures = ({ figs }: { figs?: Figure[] }) => (
  <>{figs?.map((f, i) => (
    <figure key={i} className="figure"><div dangerouslySetInnerHTML={{ __html: f.svg }} />{f.cap && <figcaption>{f.cap}</figcaption>}</figure>
  ))}</>
);

export function Pictures({ step: s }: { step: PictureFields }) {
  return (
    <>
      <Figures figs={s.fig} />
      {s.film && <FilmPicture films={s.film} />}
      {s.sched && <RunSchedule examples={s.sched} />}
      {s.swap && <SwapNeighbours example={s.swap[0]} />}
      {s.vs && <CompareSerial examples={s.vs} />}
      {s.grid && <CellPicture grid={s.grid} />}
      {s.trace && <ListTrace trace={s.trace} />}
    </>
  );
}
