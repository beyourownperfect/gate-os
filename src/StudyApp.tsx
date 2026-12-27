import { useEffect, useState } from 'react';
import './styles/study.css';
import { FairyLights } from './fun/FairyLights';
import { HeaderSwitches } from './fun/HeaderSwitches';
import { startTanpura, stopTanpura } from './fun/tanpura';
import { play, soundFor, soundIsOn, turnSound } from './fun/sounds';
import { useRoute } from './useRoute';
import { StudyProvider, useStudyData } from './useStudy';
import { BackupView } from './views/BackupView';
import { ConceptsView } from './views/ConceptsView';
import { GapsView } from './views/GapsView';
import { HighlightsView } from './views/HighlightsView';
import { QuestionView } from './views/QuestionView';
import { RoadmapView } from './views/RoadmapView';
import { SyllabusView } from './views/SyllabusView';
import { TopicView } from './views/TopicView';

const PAGES = [['', 'Roadmap'], ['notes', 'Concept Notes'], ['syllabus', 'Syllabus'], ['backup', 'Backup']];

const IN_NOTES = ['notes', 'topic', 'gaps', 'highlights']; // these pages belong to Concept Notes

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

// Fairy lights and sounds are on until you switch them off. The choice is remembered.
function useFun() {
  const [lights, setLights] = useState(() => { try { return localStorage.getItem('gateos-lights') !== 'off'; } catch { return true; } });
  const [sound, setSound] = useState(soundIsOn);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const name = soundFor(e.target as Element);
      if (name) play(name);
    };
    // Before the click changes the page, because the pressed button may be gone afterwards.
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  const [from, setFrom] = useState(0); // where the switch is, so that the lights start there
  const toggleLights = (button: HTMLElement) => {
    const box = button.getBoundingClientRect();
    setFrom(window.innerWidth - (box.left + box.right) / 2);
    play('switch');
    // Glass notes go up as the bulbs come on, and down as they go out.
    if (lights) [4, 2, 0].forEach((note, i) => play('glass', note, 0.06 + i * 0.12));
    else [0, 2, 4, 5].forEach((note, i) => play('glass', note, 0.24 + i * 0.16));
    setLights(!lights);
    try { localStorage.setItem('gateos-lights', lights ? 'off' : 'on'); } catch { /* the choice lasts for this visit */ }
  };
  const toggleSound = () => { turnSound(!sound); setSound(!sound); play('switch'); };
  // The tanpura is always off when the app opens. It has nothing to do with the sound switch.
  const [tanpura, setTanpura] = useState(false);
  const toggleTanpura = () => {
    if (tanpura) stopTanpura(); else startTanpura();
    setTanpura(!tanpura);
  };
  return { tanpura, toggleTanpura, lights, from, toggleLights, sound, toggleSound };
}

function Screen({ route: [page, id, tab, step] }: { route: string[] }) {
  if (page === 'topic' && id) return <TopicView key={id} id={id} tab={tab} step={step} />;
  if (page === 'question' && id) return <QuestionView key={id} number={id} />;
  if (page === 'notes') return <ConceptsView />;
  if (page === 'gaps') return <GapsView />;
  if (page === 'highlights') return <HighlightsView />;
  if (page === 'syllabus') return <SyllabusView wanted={id} />;
  if (page === 'backup') return <BackupView />;
  return <RoadmapView />;
}

export default function StudyApp() {
  const route = useRoute(), { theme, toggle } = useTheme(), fun = useFun();
  const { study, error, clearError } = useStudyData();
  const page = route[0] ?? '';
  useEffect(() => { if (page !== 'topic') window.scrollTo(0, 0); }, [page]);
  return (
    <>
      <header>
        <a className="brand" href="#/">GateOS</a>
        <nav aria-label="Main">
          {PAGES.map(([key, name]) => <a key={key} href={`#/${key}`} aria-current={(IN_NOTES.includes(page) ? 'notes' : page) === key ? 'page' : undefined}>{name}</a>)}
        </nav>
        <HeaderSwitches tanpura={fun.tanpura} onTanpura={fun.toggleTanpura} lights={fun.lights} onLights={fun.toggleLights} sound={fun.sound} onSound={fun.toggleSound}
          dark={theme === 'dark'} onTheme={() => { play('switch'); toggle(); }} />
      </header>
      <FairyLights on={fun.lights} from={fun.from} />
      {error && <div className="alert" role="alert"><p>{error}</p><button className="btn small" onClick={clearError}>Close</button></div>}
      {study ? <StudyProvider value={study}><Screen route={route} /></StudyProvider> : <main className="page"><p>Loading…</p></main>}
    </>
  );
}
