// The two sections of Concept Notes: your sessions, and what comes back to you (gaps and highlights).
export function NotesBar({ here }: { here: 'sessions' | 'gaps' | 'highlights' }) {
  const link = (to: string, name: string, on: boolean) => <a href={`#/${to}`} aria-current={on ? 'page' : undefined}>{name}</a>;
  return (
    <div className="topic-bar">
      <strong>Concept Notes</strong>
      <nav aria-label="Parts of Concept Notes">
        {link('notes', 'Your sessions', here === 'sessions')}
        <span className="pair">{link('gaps', 'My gaps', here === 'gaps')}{link('highlights', 'Highlights', here === 'highlights')}</span>
      </nav>
    </div>
  );
}
