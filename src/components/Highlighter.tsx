// Select words in a note or a solution to highlight them. Click a highlight to remove it.
// A place that can be marked has data-marks="<step id>". The browser paints the highlights itself (CSS Custom Highlight API),
// so nothing is added to the page that React made.
import { useEffect, useRef, useState } from 'react';
import { marksOf, placeMarks, snap, type Range as Span } from '../domain/marks';
import { play } from '../fun/sounds';
import { useStudy, type NewEntry } from '../useStudy';

interface Painted { range: Range; step: string; text: string; from: number; to: number }
interface Offer { label: string; range: Range; old: boolean; entries: NewEntry[] }

// The paragraphs of a place, without pictures, buttons and things you can play.
const LEFT_OUT = 'figure, .touch, .used, .fix, .row, button, form, label';
function blocks(box: Element): Element[] {
  const all = [box, ...box.querySelectorAll('p, li, pre')].filter((b) => b.matches('p, li, pre'));
  return all.filter((b) => !b.querySelector('p, li, pre') && !b.closest(LEFT_OUT) && b.textContent?.trim());
}

// A paragraph can hold several pieces of text. Find the place of one letter in it.
function rangeIn(block: Element, [from, to]: Span): Range {
  const range = document.createRange(), walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  let start = 0, begun = false;
  for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
    const end = start + node.length;
    if (!begun && from < end) { range.setStart(node, from - start); begun = true; }
    if (begun && to <= end) { range.setEnd(node, to - start); break; }
    start = end;
  }
  return range;
}

// What is selected now: one piece for each paragraph.
function selected(): Array<{ step: string; text: string; from: number; to: number }> {
  const selection = getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return [];
  const range = selection.getRangeAt(0);
  const places = [...document.querySelectorAll<HTMLElement>('[data-marks]')].filter((box) => range.intersectsNode(box));
  return places.flatMap((box) => blocks(box).flatMap((block) => {
    if (!range.intersectsNode(block) || !block.getClientRects().length) return [];
    const text = block.textContent!;
    const lettersBefore = (node: Node, offset: number) => {
      const r = document.createRange();
      r.selectNodeContents(block);
      r.setEnd(node, offset);
      return r.toString().length;
    };
    const from = block.contains(range.startContainer) ? lettersBefore(range.startContainer, range.startOffset) : 0;
    const to = block.contains(range.endContainer) ? lettersBefore(range.endContainer, range.endOffset) : text.length;
    const span = to > from ? snap(text, from, to) : null;
    return span ? [{ step: box.dataset.marks!, text, from: span[0], to: span[1] }] : [];
  }));
}

export function Highlighter({ topicId }: { topicId: string }) {
  const { log, record } = useStudy();
  const [offer, setOffer] = useState<Offer | null>(null);
  const painted = useRef<Painted[]>([]);
  const button = useRef<HTMLButtonElement>(null);
  const latest = useRef(offer);
  latest.current = offer;

  // Paint every highlight on the page, and again when the page shows something else.
  useEffect(() => {
    if (!('highlights' in CSS)) return;
    const marks = marksOf(log).filter((m) => m.topic === topicId);
    const paint = () => {
      painted.current = [...document.querySelectorAll<HTMLElement>('[data-marks]')].flatMap((box) => {
        const step = box.dataset.marks!, mine = marks.filter((m) => m.step === step);
        if (!mine.length) return [];
        const all = blocks(box);
        return placeMarks(mine, all.map((b) => b.textContent!)).at.map((p) => ({
          range: rangeIn(all[p.paragraph], [p.from, p.to]), step, text: p.mark.text, from: p.start,
          to: p.mark.ranges.find(([from]) => from === p.start)![1],
        }));
      });
      CSS.highlights.set('note-mark', new Highlight(...painted.current.map((p) => p.range)));
    };
    paint();
    let frame = 0;
    const watch = new MutationObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(paint); });
    if (marks.length) watch.observe(document.getElementById('root')!, { childList: true, subtree: true });
    return () => { watch.disconnect(); cancelAnimationFrame(frame); CSS.highlights.delete('note-mark'); painted.current = []; };
  }, [log, topicId]);

  const run = async (what: Offer | null) => {
    if (!what) return;
    setOffer(null);
    getSelection()?.removeAllRanges();
    play(what.old ? 'pencil' : 'marker');
    for (const entry of what.entries) if (!(await record(entry))) break;
  };

  useEffect(() => {
    const fromSelection = (): Offer | null => {
      const parts = selected();
      if (!parts.length) return null;
      return {
        label: 'Highlight', old: false, range: getSelection()!.getRangeAt(0).cloneRange(),
        entries: parts.map((p) => ({ ...p, kind: 'mark', topic: topicId, attempt: crypto.randomUUID() })),
      };
    };
    let wait = 0;
    const onSelect = () => {
      clearTimeout(wait);
      wait = window.setTimeout(() => { const next = fromSelection(); setOffer((now) => next ?? (now?.old ? now : null)); }, 180);
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element;
      if (target.closest('.mark-offer')) return;
      const hit = getSelection()?.isCollapsed && !target.closest('button, a, summary')
        ? painted.current.find((p) => [...p.range.getClientRects()].some((r) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom))
        : undefined;
      if (hit) {
        const { step, text, from, to } = hit;
        setOffer({ label: 'Remove highlight', old: true, range: hit.range, entries: [{ kind: 'unmark', topic: topicId, step, text, from, to, attempt: crypto.randomUUID() }] });
      } else setOffer((now) => (now?.old ? null : now));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOffer(null);
      if (e.key.toLowerCase() !== 'h' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|TEXTAREA/.test((e.target as Element).tagName)) return;
      const now = fromSelection();
      if (now) { e.preventDefault(); void run(now); }
    };
    const close = () => setOffer(null);
    document.addEventListener('selectionchange', onSelect);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', close);
    return () => {
      clearTimeout(wait);
      document.removeEventListener('selectionchange', onSelect);
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('hashchange', close);
    };
  }, [topicId, record]);

  // Keep the button just below the words, also while scrolling.
  useEffect(() => {
    if (!offer) return;
    const place = () => {
      const b = button.current;
      if (!b) return;
      const r = offer.range.getBoundingClientRect(), below = r.bottom + 10, gone = r.bottom < 0 || r.top > innerHeight || !r.width;
      b.style.visibility = gone ? 'hidden' : '';
      b.style.left = `${Math.max(8, Math.min(innerWidth - b.offsetWidth - 8, r.left + r.width / 2 - b.offsetWidth / 2))}px`;
      b.style.top = `${below + b.offsetHeight < innerHeight ? below : Math.max(8, r.top - b.offsetHeight - 10)}px`;
    };
    place();
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    return () => { window.removeEventListener('scroll', place); window.removeEventListener('resize', place); };
  }, [offer]);

  if (!offer) return null;
  // Pressing the button must not clear the selection first.
  return <button ref={button} className="btn go mark-offer" data-sound="none" onPointerDown={(e) => e.preventDefault()} onClick={() => void run(latest.current)}>{offer.label}</button>;
}
