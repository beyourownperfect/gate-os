// The four small switches in the header: tanpura, fairy lights, sounds, and light or dark.
import type { ReactNode } from 'react';

const Icon = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{children}</svg>;
const BULB = <Icon><path d="M9 3h6v4H9zM9 7c-3 2-4 5-3 8 1 4 4 6 6 6s5-2 6-6c1-3 0-6-3-8" /></Icon>;
const TANPURA = <Icon><g transform="rotate(35 12 12)"><path d="M10.5 2h3v9c3 .8 4.5 3 4.5 5.5a6 5.5 0 0 1-12 0C6 14 7.5 11.8 10.5 11z" /><path d="M7.5 4h3M13.5 6.5h3M9.5 17h5" /></g></Icon>;
const SPEAKER = <path d="M4 9h4l5-4v14l-5-4H4z" />;
const LOUD = <Icon>{SPEAKER}<path d="M16 9c1.5 1.8 1.5 4.2 0 6M18.5 6.500c3 3.2 3 7.8 0 11" /></Icon>;
const QUIET = <Icon>{SPEAKER}<path d="M16.5 9.500l5 5M21.5 9.500l-5 5" /></Icon>;
const SUN = <Icon><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" /></Icon>;
const MOON = <Icon><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" /></Icon>;

interface Props { tanpura: boolean; onTanpura: () => void; lights: boolean; onLights: (button: HTMLElement) => void; sound: boolean; onSound: () => void; dark: boolean; onTheme: () => void }
export function HeaderSwitches({ tanpura, onTanpura, lights, onLights, sound, onSound, dark, onTheme }: Props) {
  return (
    <div className="switches" data-sound="none">
      <button aria-pressed={tanpura} aria-label="Tanpura in C" title={tanpura ? 'Stop the tanpura' : 'Play a soft tanpura in C'} onClick={onTanpura}>{TANPURA}</button>
      <button aria-pressed={lights} aria-label="Fairy lights" title={lights ? 'Turn the fairy lights off' : 'Turn the fairy lights on'} onClick={(e) => onLights(e.currentTarget)}>{BULB}</button>
      <button aria-pressed={sound} aria-label="Sounds" title={sound ? 'Turn the sounds off' : 'Turn the sounds on'} onClick={onSound}>{sound ? LOUD : QUIET}</button>
      <button aria-label={dark ? 'Light mode' : 'Dark mode'} title={dark ? 'Light mode' : 'Dark mode'} onClick={onTheme}>{dark ? SUN : MOON}</button>
    </div>
  );
}
