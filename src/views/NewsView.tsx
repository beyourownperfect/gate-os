import { useStudy } from '../useStudy';

const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

// Every new or corrected topic, the latest first.
export function NewsView() {
  const { topics } = useStudy();
  return (
    <main className="page">
      <h1>What changed</h1>
      <p className="big">Every topic that was added or corrected. Your answers stay when a topic is updated.</p>
      <ul className="news">
        {[...topics].sort((a, b) => b.updated.localeCompare(a.updated)).map((t) => (
          <li key={t.id}>
            <span className="tag-label">{t.version > 1 ? 'Updated' : 'New'}</span>
            <strong><a href={`#/topic/${t.id}`}>{t.name}</a></strong><span className="soft">{day(t.updated)}</span>
            <p>{t.change}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
