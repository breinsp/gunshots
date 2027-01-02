// Buildings, trees and walls that come down, and a lamp bulb that breaks.
//
// There is no one sound of it: hundreds of pieces break, rub and land, each a short burst of noise, and the heavier the piece, the
// deeper, longer and louder. What makes it a house or a tree is which pieces there are and when they come.

import {backward, forward, roomFor} from "./fft.js";
import {Chance} from "./chance.js";

const RATE = 44100;
const BANK = 65536; // samples of noise kept for each pitch
const {PI, cos, exp, floor, log2, max, min, sqrt, tanh} = Math;

/** A row of pieces each: how `many`, `from` when `until` when (s), and how they `bunch` (1 evenly, above it ever fewer, below it ever
 *  more). `light` and `heavy`: pitch (Hz) of the lightest and the heaviest one. `few`: how rare the heavy ones are. `loud`: dB, of the
 *  heaviest, and `less`: dB, how much quieter the lightest is. `lasts`: s, one of 400 Hz. `splits`: how many snaps it takes to break. */
export const FALLS = {
  "Brick house": [
    {part: "cracks", many: 9, from: 0, until: 0.62, bunch: 0.8, light: 1500, heavy: 300, few: 1.1, loud: 9, less: 9, lasts: 0.016, splits: 7},
    {part: "slides", many: 100, from: 0.42, until: 1.3, bunch: 0.6, light: 2200, heavy: 190, few: 2, loud: 4, less: 17, lasts: 0.03},
    {part: "lands", many: 9, from: 0.98, until: 1.75, bunch: 1.3, light: 120, heavy: 55, few: 1, loud: 15, less: 6, lasts: 0.034},
    {part: "pieces", many: 250, from: 0.95, until: 3.1, bunch: 2.2, light: 2300, heavy: 170, few: 2.2, loud: 8, less: 20, lasts: 0.028},
    {part: "crumbs", many: 150, from: 1.4, until: 4.15, bunch: 1.7, light: 3600, heavy: 420, few: 2.4, loud: 3, less: 19, lasts: 0.017},
  ],
  "Wooden shed": [
    {part: "cracks", many: 11, from: 0, until: 0.75, bunch: 0.9, light: 1300, heavy: 330, few: 1.2, loud: 8, less: 8, lasts: 0.013, splits: 9},
    {part: "slides", many: 45, from: 0.3, until: 1.0, bunch: 0.7, light: 1900, heavy: 260, few: 1.6, loud: -1, less: 12, lasts: 0.022},
    {part: "lands", many: 5, from: 0.62, until: 1.2, bunch: 1.2, light: 190, heavy: 85, few: 1, loud: 11, less: 5, lasts: 0.03},
    {part: "pieces", many: 60, from: 0.6, until: 2.0, bunch: 1.7, light: 1400, heavy: 230, few: 1.3, loud: 4, less: 11, lasts: 0.02},
    {part: "crumbs", many: 26, from: 1.2, until: 2.6, bunch: 1.4, light: 1800, heavy: 330, few: 1.5, loud: 1, less: 13, lasts: 0.016},
  ],
  "Tree": [ // a crack at the foot, the crown through the air, and all its twigs on the ground
    {part: "cracks", many: 8, from: 0, until: 0.6, bunch: 1.3, light: 1100, heavy: 190, few: 0.9, loud: 17, less: 9, lasts: 0.016, splits: 9},
    {part: "slides", many: 420, from: 0.3, until: 1.62, bunch: 0.5, light: 5200, heavy: 1500, few: 1.4, loud: -11, less: 10, lasts: 0.02},
    {part: "lands", many: 4, from: 1.55, until: 1.8, bunch: 1.2, light: 105, heavy: 55, few: 1, loud: 12, less: 5, lasts: 0.03},
    {part: "pieces", many: 330, from: 1.5, until: 2.35, bunch: 1.3, light: 5200, heavy: 700, few: 1.7, loud: 2, less: 15, lasts: 0.012},
    {part: "crumbs", many: 60, from: 1.9, until: 2.65, bunch: 1.4, light: 5000, heavy: 1100, few: 1.6, loud: -5, less: 12, lasts: 0.012},
  ],
  "Wooden fence": [
    {part: "cracks", many: 6, from: 0, until: 0.34, bunch: 1.2, light: 1500, heavy: 420, few: 1, loud: 8, less: 8, lasts: 0.01, splits: 6},
    {part: "lands", many: 3, from: 0.3, until: 0.62, bunch: 1, light: 190, heavy: 110, few: 1, loud: 7, less: 4, lasts: 0.02},
    {part: "pieces", many: 22, from: 0.22, until: 0.8, bunch: 1.1, light: 1700, heavy: 300, few: 1.3, loud: 4, less: 10, lasts: 0.015},
    {part: "crumbs", many: 14, from: 0.55, until: 1.05, bunch: 1.3, light: 2400, heavy: 600, few: 1.5, loud: -6, less: 9, lasts: 0.012},
  ],
  "Concrete wall": [
    {part: "cracks", many: 4, from: 0, until: 0.16, bunch: 1, light: 800, heavy: 170, few: 1, loud: 15, less: 6, lasts: 0.016, splits: 4},
    {part: "slides", many: 30, from: 0.06, until: 0.44, bunch: 0.8, light: 1900, heavy: 300, few: 1.6, loud: -3, less: 12, lasts: 0.03},
    {part: "lands", many: 3, from: 0.42, until: 0.54, bunch: 1.2, light: 90, heavy: 58, few: 1, loud: 15, less: 4, lasts: 0.03},
    {part: "pieces", many: 60, from: 0.42, until: 1.15, bunch: 1.9, light: 2100, heavy: 240, few: 1.6, loud: 5, less: 15, lasts: 0.022},
    {part: "crumbs", many: 45, from: 0.7, until: 1.72, bunch: 1.5, light: 3600, heavy: 700, few: 2, loud: -3, less: 14, lasts: 0.013},
  ],
  "Lamp bulb": [ // a pop, the hood it knocks against, and thin glass on the ground: too short to ring
    {part: "cracks", many: 4, from: 0, until: 0.012, bunch: 1, light: 2400, heavy: 420, few: 0.8, loud: 14, less: 7, lasts: 0.014, splits: 2},
    {part: "slides", many: 34, from: 0.002, until: 0.075, bunch: 1.5, light: 3000, heavy: 1000, few: 1.3, loud: 3, less: 9, lasts: 0.013},
    {part: "pieces", many: 12, from: 0.34, until: 0.56, bunch: 1.2, light: 2600, heavy: 900, few: 1.3, loud: -6, less: 8, lasts: 0.011},
    {part: "crumbs", many: 10, from: 0.4, until: 0.72, bunch: 1.2, light: 3000, heavy: 1400, few: 1.5, loud: -13, less: 8, lasts: 0.01},
  ],
};

/** Noise around `pitch`, as loud as any other. */
function around(pitch, chance) {
  const size = roomFor(BANK), noise = forward(chance.normal(BANK), size);
  for (let k = 0; k < noise.re.length; k++) {
    const f = max(k * RATE / size, 1), gain = k > size / 2 ? 0 : 1 / sqrt((1 + (pitch / f) ** 4) * (1 + (f / 1.5 / pitch) ** 3.2));
    noise.re[k] *= gain;
    noise.im[k] *= gain;
  }
  const sound = backward(noise, BANK);
  let sum = 0;
  for (const one of sound) sum += one * one;
  const even = 1 / sqrt(sum / BANK);
  return sound.map(one => one * even);
}

/** All pieces of `rows`, not pressed yet. */
export function scattered(rows, {size = 1, seconds = 0, tone = 0, mix = {}, seed = 1} = {}) {
  const chance = new Chance(seed * 37 + 11), kept = new Map(), longer = size ** 0.5;
  const ends = seconds || max(...rows.map(one => one.until)) * longer + 0.15, count = floor(ends * RATE), all = new Float64Array(count);
  const noise = pitch => {
    const step = Math.round(3 * log2(pitch / 50));
    if (!kept.has(step)) kept.set(step, around(50 * 2 ** (step / 3), chance));
    return kept.get(step);
  };
  const strike = (at, pitch, loud, lasts, front) => {
    const from = floor(at * RATE), sound = noise(pitch), long = min(floor(7 * lasts * RATE), count - from, BANK), start = floor(chance.next() * (BANK - long));
    for (let i = 0; i < long; i++) all[from + i] += loud * sound[start + i] * exp(-i / RATE / lasts) * min(i / RATE / front, 1);
  };
  for (const {part, many, from, until, bunch, light, heavy, few, loud, less, lasts, splits = 1} of rows) {
    const much = mix[part] ?? 1;
    if (!(much > 0)) continue;
    for (let n = 0; n < many; n++) {
      const weight = chance.next() ** few; // 0 the lightest, 1 the heaviest
      const at = (from + (until - from) * (n && (n + chance.next()) / many) ** bunch) * longer;
      const pitch = light * (heavy / light) ** weight * chance.one(0.85, 1.18) * 2 ** (tone / 12) / size ** 0.5;
      const level = much * 10 ** ((loud - less * (1 - weight) + chance.one(-5, 4)) / 20), over = lasts * (pitch / 400) ** -0.75 * chance.one(0.7, 1.4);
      // Something that breaks goes in a row of snaps, faster and faster, and the last one is the loudest.
      let when = at;
      for (let snap = 1; snap <= splits; snap++) {
        const last = snap === splits;
        strike(when, pitch * (last ? 1 : chance.one(1.1, 1.9)), level * (last ? 1 : chance.one(0.15, 0.5)), last ? over : over * 0.4, 0.0002 + 0.15 / pitch);
        when += chance.one(0.3, 1.7) * 0.03 * (1 - snap / (splits + 1));
      }
    }
  }
  return all;
}

/** `of`: one of FALLS. `size`: 2 is one twice as large. `mix`: how much of each part. */
export function collapse(of, {drive = 0, ...rest} = {}) {
  const all = scattered(FALLS[of], rest), count = all.length;
  let most = 0;
  const block = floor(0.1 * RATE);
  for (let from = 0; from + block < count; from += block) {
    let sum = 0;
    for (let i = from; i < from + block; i++) sum += all[i] ** 2;
    most = max(most, sum / block);
  }
  const gain = 10 ** (drive / 20) * 0.35 / sqrt(most || 1), fades = floor(0.12 * RATE);
  return all.map((one, i) => tanh(one * gain) * (i > count - fades ? cos((i - count + fades) / fades * PI / 2) ** 2 : 1));
}
