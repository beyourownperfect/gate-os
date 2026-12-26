import { expect, it } from 'vitest';
import { makeLoop } from '../fun/tanpura';

const RATE = 22_050;
const [left, right] = makeLoop(() => 0.5);

// How strong one pitch is in the sound (Goertzel).
function strength(sound: Float32Array, pitch: number) {
  const k = 2 * Math.cos((2 * Math.PI * pitch) / RATE);
  let a = 0, b = 0;
  for (const x of sound) [a, b] = [x + k * a - b, a];
  return Math.sqrt(a * a + b * b - k * a * b);
}

it('plays Sa and Pa in C, and nothing from the notes between', () => {
  const c = 130.81;
  for (const note of [c / 2, c, c * 0.75, c * 1.5]) {
    for (const wrong of [note * 2 ** (1 / 12), note * 2 ** (-1 / 12)]) expect(strength(left, note)).toBeGreaterThan(10 * strength(left, wrong));
  }
});

it('stays inside the range and has no click where the loop starts again', () => {
  for (const ear of [left, right]) {
    let peak = 0, jump = 0;
    ear.forEach((x, i) => { peak = Math.max(peak, Math.abs(x)); if (i) jump = Math.max(jump, Math.abs(x - ear[i - 1])); });
    expect(peak).toBeLessThanOrEqual(1);
    expect(peak).toBeGreaterThan(0.5);
    expect(Math.abs(ear[0] - ear[ear.length - 1])).toBeLessThanOrEqual(jump);
  }
});
