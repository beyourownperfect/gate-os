import { useEffect, useState } from 'react';
import './styles/study.css';
import { useRoute } from './useRoute';
import { StudyProvider, useStudyData } from './useStudy';
import { BackupView } from './views/BackupView';
import { CoverageView } from './views/CoverageView';
import { GapsView } from './views/GapsView';
import { HighlightsView } from './views/HighlightsView';
import { NewsView } from './views/NewsView';
import { RoadmapView } from './views/RoadmapView';
import { TopicView } from './views/TopicView';

const PAGES = [['', 'Roadmap'], ['gaps', 'My gaps'], ['highlights', 'Highlights'], ['coverage', 'Coverage'], ['news', 'What changed'], ['backup', 'Backup']];

// Light or dark follows the device until you choose.
function useTheme() {
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('gateos-theme') ?? system; } catch { return system; } });
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const toggle = () => {
    const other = theme === 'dark' ? 'light' : 'dark';
    setTheme(other);
    try { localStorage.setItem('gateos-theme', other); } catch { /* the choice lasts for this visit */ }
  };
  return { theme, toggle };
}

function Screen({ route: [page, id, tab, step] }: { route: string[] }) {
  if (page === 'topic' && id) return <TopicView key={id} id={id} tab={tab} step={step} />;
  if (page === 'gaps') return <GapsView />;
  if (page === 'highlights') return <HighlightsView />;
  if (page === 'coverage') return <CoverageView wanted={id} />;
  if (page === 'news') return <NewsView />;
  if (page === 'backup') return <BackupView />;
  return <RoadmapView />;
}

export default function StudyApp() {
  const route = useRoute(), { theme, toggle } = useTheme();
  const { study, error, clearError } = useStudyData();
  const page = route[0] ?? '';
  useEffect(() => { if (page !== 'topic') window.scrollTo(0, 0); }, [page]);
  return (
    <>
      <header>
        <a className="brand" href="#/">GateOS</a>
        <nav aria-label="Main">
          {PAGES.map(([key, name]) => <a key={key} href={`#/${key}`} aria-current={page === key ? 'page' : undefined}>{name}</a>)}
        </nav>
        <button className="theme" onClick={toggle}>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
      </header>
      {error && <div className="alert" role="alert"><p>{error}</p><button className="btn small" onClick={clearError}>Close</button></div>}
      {study ? <StudyProvider value={study}><Screen route={route} /></StudyProvider> : <main className="page"><p>Loading…</p></main>}
    </>
  );
}
