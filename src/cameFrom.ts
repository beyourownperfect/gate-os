// The page a question was opened from, so that its back link leads there again.
const PAGES: Record<string, string> = { '': 'the paper', syllabus: 'the syllabus', gaps: 'My gaps', highlights: 'Highlights' };
const KEY = 'gateos-came-from';

const pageIn = (address: string) => (address.split('#')[1] ?? '').replace(/^\//, '').split('/')[0];

// Kept for this tab only, so that the link is still right after a reload.
let from = '', before = '';
try { from = sessionStorage.getItem(KEY) ?? ''; } catch { /* then it leads to the paper */ }
window.addEventListener('hashchange', (e) => {
  const page = pageIn(e.oldURL);
  before = page;
  if (!(page in PAGES)) return;
  from = page;
  try { sessionStorage.setItem(KEY, page); } catch { /* it lasts until a reload */ }
});

export const cameFrom = () => ({ page: from, back: `Back to ${PAGES[from]}` });
// Did you come here straight from a question or a topic?
export const fromQuestion = () => before === 'question' || before === 'topic';
