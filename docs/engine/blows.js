// Blows without a charge in them: bullets that hit, vehicles that run into something, and shells that only open.
//
// Each is a few layers of noise that begin almost at once, the higher the shorter, and then it is over: nothing rings on, and nothing falls
// down afterwards. What is hit tells in the pitch: earth is soft and deep, a wall is hard and broad, and a thick plate gives one heavy, dead
// knock. A plate that rang would be foil, or a pan.

import {Chance} from "./chance.js";
import {band, hump, low} from "./rockets.js";

const RATE = 44100;
const {PI, cos, exp, floor, sqrt, tanh} = Math;

/** Each layer: `loud` (dB), the `pitch` (Hz) it is loudest at, how many octaves `wide` it is, `lasts` (s), `front` (s until it is there) and
 *  `after` (s). `dark`: Hz, above it there is little. `seconds`: all of it. */
export const BLOWS = {
  "Bullet, earth": {drive: 5, dark: 2600, seconds: 0.45, layers: [
    {loud: 7, pitch: 1150, wide: 1.2, lasts: 0.01, front: 0.0003, after: 0},
    {loud: 7, pitch: 330, wide: 0.9, lasts: 0.045, front: 0.001, after: 0.001},
    {loud: 7, pitch: 140, wide: 0.8, lasts: 0.07, front: 0.003, after: 0.002},
    {loud: -11, pitch: 420, wide: 1.1, lasts: 0.12, front: 0.02, after: 0.02}, // the dirt that it throws up, all of it at once
  ]},
  "Bullet, wall": {drive: 7, dark: 5200, seconds: 0.5, layers: [
    {loud: 8, pitch: 2000, wide: 1.3, lasts: 0.006, front: 0.0001, after: 0},
    {loud: 9, pitch: 720, wide: 1.1, lasts: 0.028, front: 0.0004, after: 0.0005},
    {loud: 7, pitch: 240, wide: 0.9, lasts: 0.06, front: 0.002, after: 0.001},
    {loud: -10, pitch: 560, wide: 1.1, lasts: 0.1, front: 0.01, after: 0.015},
  ]},
  "Bullet, plate": {drive: 6, dark: 3200, seconds: 0.45, layers: [
    {loud: 8, pitch: 1400, wide: 1.1, lasts: 0.008, front: 0.0001, after: 0},
    {loud: 9, pitch: 520, wide: 0.75, lasts: 0.04, front: 0.0004, after: 0.0003},
    {loud: 8, pitch: 210, wide: 0.7, lasts: 0.085, front: 0.0015, after: 0.001},
    {loud: 2, pitch: 95, wide: 0.7, lasts: 0.09, front: 0.004, after: 0.001},
  ]},
  "Vehicle, hard": {drive: 7, dark: 1900, seconds: 1.3, layers: [ // into a wall, or into another one: the first blow, and all that gives way behind it
    {loud: 5, pitch: 900, wide: 1.2, lasts: 0.03, front: 0.001, after: 0},
    {loud: 9, pitch: 300, wide: 1, lasts: 0.1, front: 0.003, after: 0},
    {loud: 12, pitch: 95, wide: 0.9, lasts: 0.16, front: 0.004, after: 0},
    {loud: 4, pitch: 420, wide: 1, lasts: 0.08, front: 0.012, after: 0.07},
    {loud: 6, pitch: 170, wide: 0.9, lasts: 0.14, front: 0.015, after: 0.11},
    {loud: -4, pitch: 130, wide: 1, lasts: 0.3, front: 0.05, after: 0.2},
  ]},
  "Vehicle, soft": {drive: 4, dark: 900, seconds: 0.9, layers: [ // it only bumps
    {loud: 4, pitch: 360, wide: 1, lasts: 0.045, front: 0.003, after: 0},
    {loud: 10, pitch: 120, wide: 0.9, lasts: 0.12, front: 0.005, after: 0},
    {loud: 2, pitch: 150, wide: 0.9, lasts: 0.1, front: 0.012, after: 0.09},
  ]},
  "Shell that opens": {drive: 6, dark: 1400, seconds: 1, layers: [ // it strikes the ground, and a small charge throws the smoke out of it
    {loud: 5, pitch: 600, wide: 1.1, lasts: 0.025, front: 0.0008, after: 0},
    {loud: 9, pitch: 210, wide: 1, lasts: 0.09, front: 0.002, after: 0},
    {loud: 11, pitch: 80, wide: 0.9, lasts: 0.17, front: 0.004, after: 0},
  ]},
  // What an aircraft throws out. Aboard, a real one is a knock through the whole airframe (60 to 250 Hz) and a snap that is over at once, and behind
  // it, for a third of a second, it lights. These three lean towards one of them each.
  "Flare, knock": {drive: 7, dark: 1500, seconds: 0.7, layers: [
    {loud: 4, pitch: 520, wide: 1, lasts: 0.016, front: 0.0006, after: 0},
    {loud: 10, pitch: 190, wide: 0.8, lasts: 0.06, front: 0.0015, after: 0},
    {loud: 13, pitch: 78, wide: 0.8, lasts: 0.12, front: 0.003, after: 0},
  ]},
  "Flare, snap and rush": {drive: 6, dark: 4200, seconds: 0.9, layers: [
    {loud: 11, pitch: 1900, wide: 1.4, lasts: 0.007, front: 0.0002, after: 0},
    {loud: 8, pitch: 420, wide: 1.1, lasts: 0.03, front: 0.0008, after: 0},
    {loud: 8, pitch: 110, wide: 0.9, lasts: 0.07, front: 0.002, after: 0},
    {loud: 3, pitch: 780, wide: 1.2, lasts: 0.28, front: 0.03, after: 0.025},
  ]},
  "Flare, rush": {drive: 5, dark: 2400, seconds: 1.5, layers: [
    {loud: 3, pitch: 240, wide: 1, lasts: 0.04, front: 0.003, after: 0},
    {loud: 7, pitch: 380, wide: 1.1, lasts: 0.55, front: 0.07, after: 0.02},
    {loud: 6, pitch: 150, wide: 1, lasts: 0.5, front: 0.05, after: 0.01},
    {loud: 0, pitch: 950, wide: 1, lasts: 0.35, front: 0.05, after: 0.03},
  ]},
};

/** `size`: of what hits. The larger, the deeper and the longer. */
export function blow(of, {size = 1, seed = 1, tone = 0} = {}) {
  const {drive, dark, seconds, layers} = BLOWS[of], chance = new Chance(seed * 73 + 11), count = floor(seconds * size ** 0.3 * RATE), sound = new Float64Array(count);
  for (const {loud, pitch, wide, lasts, front, after} of layers) {
    const at = pitch * chance.one(0.88, 1.14) / size ** 0.4, over = lasts * chance.one(0.85, 1.2) * size ** 0.3, from = after * chance.one(0.8, 1.25), gain = 10 ** ((loud + chance.one(-1.5, 1.5) + tone * (pitch > 600)) / 20);
    const noise = band(chance.normal(count + RATE), f => hump(at, wide)(f) * low(dark / size ** 0.2, 2)(f)).slice(RATE / 2, RATE / 2 + count);
    const even = gain / sqrt(noise.reduce((sum, one) => sum + one * one, 0) / count);
    for (let i = floor(from * RATE); i < count; i++) {
      const since = Math.max(0, i / RATE - from);
      sound[i] += even * noise[i] * (1 - exp(-since / front)) * exp(-((since / over) ** 1.15));
    }
  }
  const last = floor(0.06 * RATE), into = 0.16 * 10 ** (drive / 20);
  return sound.map((one, i) => tanh(into * one) * (i > count - last ? cos((i - count + last) / last * PI / 2) ** 2 : 1));
}
