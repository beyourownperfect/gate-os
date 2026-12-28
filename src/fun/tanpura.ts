// A soft tanpura in C, for riyaaz or for a quiet background. It is worked out once in the browser, so there is no sound file.
// Four strings are plucked in turn: Pa, Sa, Sa and the low Sa. Pa is the natural fifth, 3/2 of Sa.

const RATE = 22_050;
const SA = 130.81; // C, below middle C
const RING = 9; // seconds a string rings
const CYCLE = 5.2, CYCLES = 4; // the loop is long enough that it does not sound like one
const STRINGS = [
  { pitch: SA * 0.75, at: 0, level: 0.85, side: 0.35 },
  { pitch: SA, at: 1.15, level: 0.8, side: 0.55 },
  { pitch: SA * 1.0012, at: 2.2, level: 0.8, side: 0.45 }, // a hair apart from the string before it, so the two shimmer
  { pitch: SA / 2, at: 3.25, level: 1, side: 0.65 },
];

// One pluck, as a sum of overtones. On a real tanpura the bridge makes the bright overtones wander down
// from high to low while the string rings. That shimmer is called jivari, and `bright` follows it.
export function pluck(pitch: number): Float32Array {
  const out = new Float32Array(RING * RATE), step = 128;
  for (let n = 1; n <= 40 && n * pitch < 5000; n++) {
    const turn = (2 * Math.PI * n * pitch) / RATE, twoCos = 2 * Math.cos(turn);
    let before = -Math.sin(turn), now = 0, level = 0;
    for (let i = 0; i < out.length; i += step) {
      const t = (i + step) / RATE, bright = 3 + 15 * Math.exp(-t / 1.7);
      const jivari = 0.35 + 1.6 * Math.exp(-(((n - bright) / 3) ** 2));
      const target = (jivari / n ** 0.75) * Math.exp(-t * (0.3 + 0.035 * n)) * Math.min(1, t / 0.03) * Math.min(1, (RING - t) / 1.5);
      const change = (target - level) / step;
      for (let k = i; k < i + step && k < out.length; k++) {
        level += change;
        out[k] += now * level;
        [before, now] = [now, twoCos * now - before];
      }
    }
  }
  return out;
}

// The whole loop for the left and right ear. A string that still rings at the end goes on at the start, so nobody hears a seam.
export function makeLoop(random: () => number = Math.random): [Float32Array, Float32Array] {
  const length = Math.round(CYCLE * CYCLES * RATE), left = new Float32Array(length), right = new Float32Array(length);
  for (const s of STRINGS) {
    const sound = pluck(s.pitch);
    for (let c = 0; c < CYCLES; c++) {
      // No hand plucks twice in exactly the same way.
      const start = Math.round((c * CYCLE + s.at + (random() - 0.5) * 0.08) * RATE) + length, level = s.level * (0.88 + random() * 0.24);
      for (let i = 0; i < sound.length; i++) {
        const at = (start + i) % length;
        left[at] += sound[i] * level * (1 - s.side);
        right[at] += sound[i] * level * s.side;
      }
    }
  }
  let peak = 0;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  for (let i = 0; i < length; i++) { left[i] /= peak; right[i] /= peak; }
  return [left, right];
}

const VOLUME = 0.22; // well below the voice of someone singing or reading
let playing: { audio: AudioContext; gain: GainNode; source: AudioBufferSourceNode } | null = null;
let loop: AudioBuffer | null = null;

export function startTanpura() {
  if (playing) return;
  const audio = new AudioContext(), source = audio.createBufferSource(), gain = audio.createGain();
  if (!loop) {
    const [left, right] = makeLoop();
    loop = audio.createBuffer(2, left.length, RATE);
    loop.getChannelData(0).set(left);
    loop.getChannelData(1).set(right);
  }
  source.buffer = loop;
  source.loop = true;
  gain.gain.setValueAtTime(0, audio.currentTime);
  gain.gain.linearRampToValueAtTime(VOLUME, audio.currentTime + 3);
  source.connect(gain).connect(audio.destination);
  source.start(0, CYCLE * CYCLES - 0.3); // just before a new round begins
  playing = { audio, gain, source };
}

export function stopTanpura() {
  if (!playing) return;
  const { audio, gain } = playing, now = audio.currentTime;
  playing = null;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + 1.5);
  setTimeout(() => void audio.close(), 1700);
}
