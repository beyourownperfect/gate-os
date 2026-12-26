// Foley sounds: paper, pencil, marker, wood and glass. Each is made in the browser from filtered noise and short tones,
// so there are no sound files to load and they work offline.

export type Sound = 'tap' | 'page' | 'pencil' | 'marker' | 'right' | 'wrong' | 'switch' | 'bell' | 'glass';

const KEY = 'gateos-sound';
let on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
export const soundIsOn = () => on;
export function turnSound(value: boolean) {
  on = value;
  try { localStorage.setItem(KEY, value ? 'on' : 'off'); } catch { /* the choice lasts for this visit */ }
}

interface Desk { audio: BaseAudioContext; out: AudioNode; noise: AudioBuffer; at: number }

// Rubbing and rustling: noise through a filter that slides from one pitch to another.
function rub(d: Desk, start: number, length: number, from: number, to: number, volume: number, sharp = 1) {
  const source = d.audio.createBufferSource(), filter = d.audio.createBiquadFilter(), gain = d.audio.createGain(), t = d.at + start;
  source.buffer = d.noise;
  filter.type = 'bandpass';
  filter.Q.value = sharp;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + length * 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(filter).connect(gain).connect(d.out);
  source.start(t, Math.random() * 0.5, length);
}

// Something struck: a tone that starts at once and dies away.
function strike(d: Desk, start: number, length: number, pitch: number, volume: number, bend = 1) {
  const tone = d.audio.createOscillator(), gain = d.audio.createGain(), t = d.at + start;
  tone.frequency.setValueAtTime(pitch, t);
  tone.frequency.exponentialRampToValueAtTime(pitch * bend, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  tone.connect(gain).connect(d.out);
  tone.start(t);
  tone.stop(t + length);
}

// A bar of wood or glass rings at its own pitch and, more softly and shortly, at higher ones.
function bar(d: Desk, start: number, length: number, pitch: number, volume: number, high = 4) {
  strike(d, start, length, pitch, volume);
  strike(d, start, length * 0.4, pitch * high, volume * 0.25);
}

// Glass bulbs, tuned so that any two sound well together.
const NOTES = [1047, 1175, 1319, 1568, 1760, 2093];

const RECIPES: Record<Sound, (d: Desk, v: number, note: number) => void> = {
  tap: (d, v) => { rub(d, 0, 0.02, 2400 * v, 1500, 0.35); strike(d, 0, 0.06, 420 * v, 0.22, 0.6); },
  page: (d, v) => { rub(d, 0, 0.2, 900 * v, 4200, 0.3, 0.7); rub(d, 0.13, 0.16, 5200, 1800 * v, 0.24, 0.8); strike(d, 0.24, 0.05, 140, 0.12, 0.7); },
  pencil: (d, v) => { rub(d, 0, 0.06, 3200 * v, 4200, 0.4, 2); rub(d, 0.075, 0.1, 3600, 5400 * v, 0.45, 2); },
  marker: (d, v) => { rub(d, 0, 0.32, 1500 * v, 2300, 0.4, 3); strike(d, 0.06, 0.2, 1900 * v, 0.018, 1.15); },
  right: (d) => { bar(d, 0, 0.35, 659, 0.3); bar(d, 0.1, 0.55, 988, 0.3); },
  wrong: (d, v) => { strike(d, 0, 0.18, 150 * v, 0.5, 0.55); rub(d, 0, 0.09, 700, 260, 0.35, 0.7); },
  switch: (d) => { rub(d, 0, 0.015, 3800, 2600, 0.5, 1.5); strike(d, 0.012, 0.04, 260, 0.25, 0.7); },
  bell: (d) => { bar(d, 0, 1.6, 1568, 0.2, 2.76); bar(d, 0.18, 1.8, 2093, 0.18, 2.76); },
  glass: (d, _v, note) => bar(d, 0, 0.7, NOTES[note % NOTES.length], 0.16, 2.7),
};

// The same tap a hundred times sounds like a machine, so each one is a little higher or lower.
const vary = () => 0.92 + Math.random() * 0.16;

export function perform(audio: BaseAudioContext, sound: Sound, at = 0, note = 0) {
  const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const out = audio.createGain();
  out.gain.value = 0.5;
  out.connect(audio.destination);
  RECIPES[sound]({ audio, out, noise, at }, vary(), note);
}

let context: AudioContext | null = null;
export function play(sound: Sound, note = 0, delay = 0) {
  // A browser allows sound only after the first click or key.
  if (!on || typeof AudioContext === 'undefined' || navigator.userActivation?.hasBeenActive === false) return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    perform(context, sound, context.currentTime + 0.005 + delay, note);
  } catch {
    // No sound is never a reason to stop studying.
  }
}

// Which sound belongs to what was pressed. data-sound on an element overrules this; "none" is silent.
export function soundFor(target: Element): Sound | null {
  const own = target.closest<HTMLElement>('[data-sound]')?.dataset.sound;
  if (own) return own === 'none' ? null : (own as Sound);
  if (target.closest('.tiles a')) return 'page';
  if (target.closest('.options, .choose li, .tiles')) return target.closest('button') ? 'pencil' : null;
  if (target.closest('a[href^="#"], summary, aside button, .btn.go')) return 'page';
  return target.closest('button, a, label.btn') ? 'tap' : null;
}
