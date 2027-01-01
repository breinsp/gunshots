// Explosions from so far away that nothing is left of the one wave they began as.
//
// Wind, warm air and every slope on the way have torn it into thousands of arrivals, each a little later than the one before.
// That is noise, and what tells one explosion from another is how loud each pitch of it is, and for how long. So it is put together
// from a few layers of noise: the crack, the boom, what the land rolls after it, fuel that burns, and whatever goes off later.
//
// The numbers in MADE_OF were fitted by computer, to within 2 dB at every pitch and moment, to what such explosions sound like.

import {backward, forward, roomFor} from "./fft.js";
import {Chance} from "./chance.js";

const RATE = 44100;
const AGAINST = 200; // Hz: what `lasts` holds for. Above it a layer is over sooner, by the power `lean`.
const NEAR = 1000; // m: where all of them are as in MADE_OF
const {PI, abs, cos, exp, log2, max, min, sqrt, tanh} = Math;

/** Each layer: `loud` (dB), `pitch` (Hz) it is loudest at, `dull` (how steeply it falls off above that), `lasts` (s),
 *  `lean`, `swells` (s until it is there), `after` (s), and for a whole row of them how many `times` `within` how many s. */
export const MADE_OF = {
  "Bomb": [
    {part: "crack", loud: 4, pitch: 150, dull: 1.2, lasts: 0.016, lean: 0.2, swells: 0.0003, after: 0},
    {part: "crack", loud: 1, pitch: 190, dull: 2, lasts: 0.11, lean: 0.5, swells: 0.002, after: 0},
    {part: "boom", loud: 5, pitch: 38, dull: 2, lasts: 0.45, lean: 0.4, swells: 0.005, after: 0},
    {part: "roll", loud: -14, pitch: 85, dull: 2.1, lasts: 1.9, lean: 0.5, swells: 0.4, after: 0},
    {part: "later", loud: -7, pitch: 66, dull: 2.1, lasts: 0.4, lean: 0.4, swells: 0.12, after: 0.6, times: 6, within: 3.6},
  ],
  "Artillery shell": [
    {part: "boom", loud: -4.3, pitch: 63, dull: 1.22, lasts: 0.084, lean: 0.88, swells: 0.0096, after: 0},
    {part: "crack", loud: -7.8, pitch: 175, dull: 2.74, lasts: 0.407, lean: 0.04, swells: 0.0047, after: 0},
    {part: "roll", loud: -6.9, pitch: 80, dull: 2.06, lasts: 0.242, lean: 0.35, swells: 0.0021, after: 0.18},
  ],
  "Tank shell": [
    {part: "crack", loud: -10.4, pitch: 1017, dull: 0.96, lasts: 0.566, lean: 0.36, swells: 0.0610, after: 0},
    {part: "boom", loud: -3.7, pitch: 40, dull: 0.50, lasts: 0.068, lean: 0.47, swells: 0.0120, after: 0},
    {part: "roll", loud: -4.8, pitch: 133, dull: 1.53, lasts: 0.221, lean: 0.65, swells: 0.0054, after: 0},
  ],
  "Aircraft crash": [
    {part: "boom", loud: 0.5, pitch: 54, dull: 2.15, lasts: 0.030, lean: 0.00, swells: 0.0115, after: 0},
    {part: "crack", loud: -5.2, pitch: 349, dull: 1.87, lasts: 0.546, lean: 0.90, swells: 0.0273, after: 0},
    {part: "fire", loud: 9.0, pitch: 47, dull: 1.50, lasts: 0.212, lean: 0.00, swells: 0.6243, after: 0.11},
    {part: "later", loud: -7.8, pitch: 56, dull: 1.37, lasts: 0.987, lean: 0.18, swells: 0.0300, after: 0.97},
    {part: "later", loud: -13.2, pitch: 517, dull: 2.56, lasts: 0.691, lean: 0.25, swells: 0.0366, after: 1.42},
    {part: "later", loud: -11, pitch: 90, dull: 1.6, lasts: 0.07, lean: 0.2, swells: 0.003, after: 0.25, times: 6, within: 0.8},
  ],
  "Burning vehicle": [
    {part: "boom", loud: 10.0, pitch: 48, dull: 1.55, lasts: 0.037, lean: 0.00, swells: 0.0353, after: 0},
    {part: "crack", loud: -13.4, pitch: 497, dull: 2.18, lasts: 0.461, lean: 0.00, swells: 0.0101, after: 0},
    {part: "fire", loud: -6.0, pitch: 59, dull: 1.23, lasts: 0.400, lean: 0.20, swells: 0.0635, after: 0.11},
    {part: "roll", loud: -23.3, pitch: 132, dull: 1.22, lasts: 3.000, lean: 0.04, swells: 0.8386, after: 0.25},
    {part: "later", loud: -19, pitch: 300, dull: 1.0, lasts: 0.06, lean: 0.1, swells: 0.001, after: 0.7, times: 9, within: 1.9},
  ],
  "Guided missile": [
    {part: "boom", loud: -0.2, pitch: 58, dull: 1.20, lasts: 0.119, lean: 0.51, swells: 0.0138, after: 0},
    {part: "crack", loud: -9.3, pitch: 670, dull: 2.57, lasts: 0.653, lean: 0.24, swells: 0.0766, after: 0.05},
    {part: "roll", loud: -4.8, pitch: 67, dull: 1.43, lasts: 0.634, lean: 0.02, swells: 0.4082, after: 0},
  ],
  "Rocket": [
    {part: "crack", loud: -12.8, pitch: 1208, dull: 1.26, lasts: 0.128, lean: 0.00, swells: 0.0231, after: 0},
    {part: "boom", loud: -1.0, pitch: 93, dull: 1.30, lasts: 0.103, lean: 0.34, swells: 0.0073, after: 0},
    {part: "roll", loud: -7.8, pitch: 69, dull: 1.23, lasts: 0.439, lean: 0.00, swells: 1.0000, after: 0},
  ],
  "Hand grenade": [
    {part: "crack", loud: -14.3, pitch: 939, dull: 1.16, lasts: 0.140, lean: 0.08, swells: 0.0117, after: 0},
    {part: "boom", loud: -5.5, pitch: 135, dull: 1.66, lasts: 0.137, lean: 0.01, swells: 0.0005, after: 0},
  ],
  "Small grenade": [
    {part: "boom", loud: -3.7, pitch: 124, dull: 1.80, lasts: 0.168, lean: 0.00, swells: 0.0039, after: 0},
    {part: "crack", loud: 8.1, pitch: 590, dull: 1.03, lasts: 0.077, lean: 0.90, swells: 0.0754, after: 0},
  ],
  "Missile, high up": [ // no ground anywhere near: a crack, and it is over
    {part: "crack", loud: 0, pitch: 2400, dull: 0.8, lasts: 0.045, lean: 0.1, swells: 0.0003, after: 0},
    {part: "boom", loud: -9, pitch: 420, dull: 1.6, lasts: 0.08, lean: 0.3, swells: 0.0006, after: 0},
    {part: "roll", loud: -25, pitch: 700, dull: 1.3, lasts: 0.28, lean: 0.3, swells: 0.03, after: 0.03},
  ],
};

/** What is heard of a shot without a charge in it that strikes something: many tons take a blow, so nearly all of it lies below 200 Hz, and
 *  the crack on top is over at once. Steel this thick does not ring, or a tank would be a bell. Made by ear. */
export const STRUCK = {
  "Steel": [
    {part: "crack", loud: 2, pitch: 900, dull: 1.0, lasts: 0.008, lean: 0.1, swells: 0.0001, after: 0},
    {part: "body", loud: 2, pitch: 210, dull: 2, lasts: 0.034, lean: 0.3, swells: 0.0006, after: 0},
    {part: "boom", loud: 5, pitch: 70, dull: 2, lasts: 0.085, lean: 0.4, swells: 0.0012, after: 0},
  ],
  "Steel, far away": [
    {part: "crack", loud: -3, pitch: 495, dull: 1.0, lasts: 0.0136, lean: 0.1, swells: 0.0003, after: 0},
    {part: "body", loud: 2, pitch: 168, dull: 2, lasts: 0.0578, lean: 0.3, swells: 0.0018, after: 0},
    {part: "boom", loud: 5, pitch: 56, dull: 2, lasts: 0.1445, lean: 0.4, swells: 0.0036, after: 0},
    {part: "roll", loud: -17, pitch: 90, dull: 2, lasts: 0.35, lean: 0.3, swells: 0.04, after: 0.02},
  ],
  "Steel, gone through": [
    {part: "crack", loud: 1, pitch: 800, dull: 1.0, lasts: 0.009, lean: 0.1, swells: 0.0001, after: 0},
    {part: "body", loud: 2, pitch: 180, dull: 2, lasts: 0.04, lean: 0.3, swells: 0.0006, after: 0},
    {part: "boom", loud: 5, pitch: 62, dull: 2, lasts: 0.09, lean: 0.4, swells: 0.0012, after: 0},
    {part: "later", loud: 2, pitch: 48, dull: 2, lasts: 0.14, lean: 0.4, swells: 0.006, after: 0.085},
    {part: "later", loud: -6, pitch: 120, dull: 2.2, lasts: 0.07, lean: 0.4, swells: 0.003, after: 0.09},
    {part: "roll", loud: -15, pitch: 75, dull: 2.2, lasts: 0.3, lean: 0.4, swells: 0.05, after: 0.1},
  ],
  "Steel, gone through, far away": [
    {part: "crack", loud: -4, pitch: 440, dull: 1.0, lasts: 0.0153, lean: 0.1, swells: 0.0003, after: 0},
    {part: "body", loud: 2, pitch: 144, dull: 2, lasts: 0.068, lean: 0.3, swells: 0.0018, after: 0},
    {part: "boom", loud: 5, pitch: 49.6, dull: 2, lasts: 0.153, lean: 0.4, swells: 0.0036, after: 0},
    {part: "roll", loud: -15, pitch: 60, dull: 2.2, lasts: 0.51, lean: 0.4, swells: 0.15, after: 0.1},
    {part: "roll", loud: -17, pitch: 90, dull: 2, lasts: 0.35, lean: 0.3, swells: 0.04, after: 0.02},
  ],
  "Earth": [
    {part: "crack", loud: 0, pitch: 700, dull: 1.1, lasts: 0.009, lean: 0.1, swells: 0.0001, after: 0},
    {part: "body", loud: -1, pitch: 240, dull: 1.8, lasts: 0.03, lean: 0.3, swells: 0.0008, after: 0.006},
    {part: "boom", loud: 6, pitch: 54, dull: 1.9, lasts: 0.12, lean: 0.4, swells: 0.0015, after: 0.006},
  ],
  "Earth, far away": [
    {part: "crack", loud: -5, pitch: 385, dull: 1.1, lasts: 0.0153, lean: 0.1, swells: 0.0003, after: 0},
    {part: "body", loud: -1, pitch: 192, dull: 1.8, lasts: 0.051, lean: 0.3, swells: 0.0024, after: 0.006},
    {part: "boom", loud: 6, pitch: 43.2, dull: 1.9, lasts: 0.204, lean: 0.4, swells: 0.0045, after: 0.006},
    {part: "roll", loud: -17, pitch: 90, dull: 2, lasts: 0.35, lean: 0.3, swells: 0.04, after: 0.02},
  ],
};

/** Small ones come as one thump, and only large ones in gusts. How far each octave of the noise is evened out: 0 not at all, 1 wholly. */
const EVEN = {"Hand grenade": 0.8, "Small grenade": 0.8, "Missile, high up": 0.8, "Rocket": 0.6, "Tank shell": 0.4, "Burning vehicle": 0.3};

/** `sound` with its ups and downs over `long` samples taken out, as far as `even` says. */
function evened(sound, long, even) {
  const {length} = sound, sums = new Float64Array(length + 1);
  for (let i = 0; i < length; i++) sums[i + 1] = sums[i] + sound[i] ** 2;
  const usual = sums[length] / length || 1;
  return sound.map((one, i) => {
    const from = max(0, i - long), to = min(length, i + long + 1);
    return one * (((sums[to] - sums[from]) / (to - from)) / usual + 0.01) ** (-even / 2);
  });
}

/** Noise of a layer, `count` samples of it. Each octave is over at its own time. */
function layer({pitch, dull, lasts, lean, swells}, count, chance, air, steady) {
  const size = roomFor(count), {re, im} = forward(chance.normal(count), size), half = size / 2, each = RATE / size;
  const loud = new Float64Array(half + 1);
  let all = 0;
  for (let k = 1; k <= half; k++) {
    const f = k * each;
    if (f < 18) continue;
    loud[k] = 1 / sqrt((1 + (pitch / f) ** 5) * (1 + (f / 1.3 / pitch) ** (2 * dull)));
    all += loud[k] ** 2;
  }
  const even = sqrt(half / all), heard = new Float64Array(count);
  for (let octave = 0; octave < 10; octave++) {
    const middle = 31.25 * 2 ** octave, parts = {re: new Float64Array(re.length), im: new Float64Array(im.length), size};
    let any = false;
    for (let k = max(1, Math.floor(middle / 2 / each)); k <= min(half, middle * 2 / each); k++) {
      const off = log2(k * each / middle), share = octave === 0 && off < 0 ? 1 : octave === 9 && off > 0 ? 1 : abs(off) < 1 ? cos(off * PI / 2) ** 2 : 0;
      const gain = share * loud[k] * even * exp(-air * (k * each / 1000) ** 1.5);
      if (gain < 1e-6) continue;
      parts.re[k] = re[k] * gain;
      parts.im[k] = im[k] * gain;
      any = true;
    }
    if (!any) continue;
    const noise = backward(parts, count), sound = steady ? evened(noise, Math.trunc(RATE * max(0.004, 0.75 / middle)), steady) : noise, over = lasts * (middle / AGAINST) ** -lean;
    for (let i = 0; i < count; i++) {
      const at = i / RATE, left = exp(-at / over);
      if (left < 1e-5) break;
      heard[i] += sound[i] * left * (1 - exp(-at / swells));
    }
  }
  return heard;
}

/** Pressing a boom makes it hiss. Octave by octave, `pressed` is turned down to what it was in `before`. */
function cleared(pressed, before) {
  const size = roomFor(pressed.length + 2000), is = forward(pressed, size), was = forward(before, size), half = size / 2;
  const sums = [new Float64Array(11), new Float64Array(11)], octaveOf = k => max(log2(k * RATE / size / 31.25), 0);
  for (let k = 1; k <= half; k++) {
    const octave = Math.round(octaveOf(k));
    sums[0][octave] += is.re[k] ** 2 + is.im[k] ** 2;
    sums[1][octave] += was.re[k] ** 2 + was.im[k] ** 2;
  }
  const [now, then] = sums.map(one => one.reduce((sum, each) => sum + each, 0));
  const gains = Array.from(sums[0], (power, octave) => power > 0 ? min(0.5 * Math.log10(max(sums[1][octave] / then, 1e-12) / (power / now)), 0) : 0);
  for (let k = 1; k <= half; k++) {
    const at = octaveOf(k), under = min(Math.floor(at), 9), gain = 10 ** (gains[under] + (gains[under + 1] - gains[under]) * min(at - under, 1));
    is.re[k] *= gain;
    is.im[k] *= gain;
  }
  return backward(is, pressed.length);
}

/** All layers of `rows` in one, not pressed yet, `count` samples or as long as it takes. */
export function layered(rows, {size = 1, farther = 1, seconds = 0, tone = 0, mix = {}, seed = 1, even = 0} = {}) {
  const chance = new Chance(seed * 31 + 7), layers = [];
  for (const one of rows) {
    const {times = 1, within = 0, part} = one, loud = (mix[part] ?? 1) * 10 ** ((one.loud + chance.one(-1, 1)) / 20) * (part === "roll" ? farther ** 0.25 : 1);
    for (let n = 0; n < times; n++) {
      // A row of them: some louder than others, and fewer and fewer.
      const later = times > 1 ? within * chance.next() ** 1.4 : 0, less = times > 1 ? 10 ** (chance.one(-8, 2) / 20) : 1;
      if (!(loud > 0)) continue;
      layers.push({...one, loud: loud * less, pitch: one.pitch / size ** 0.7 * chance.one(0.92, 1.08) * (times > 1 ? chance.one(0.75, 1.35) : 1),
        lasts: one.lasts * size ** 0.5 * chance.one(0.9, 1.1), after: one.after ? (one.after * chance.one(0.9, 1.15) + later) * size ** 0.3 : 0});
    }
  }
  const ends = one => one.after + 5 * one.swells / (1 + one.swells) + 7 * one.lasts * max((one.pitch / 2 / AGAINST) ** -one.lean, 1);
  const count = Math.trunc(RATE * (seconds || min(max(0.4, ...layers.map(ends)), 9))), all = new Float64Array(count);
  const air = max(farther - 1, -0.5) * 0.12;
  for (const one of layers) {
    const from = Math.trunc(one.after * RATE), long = min(count - from, Math.trunc((ends(one) - one.after) * RATE));
    if (long < 64) continue;
    const at = one.after ? 1 : one.swells < 0.07 ? 0.25 : 1; // the front is there at once
    const sound = layer({...one, swells: one.swells * at, dull: max(one.dull - tone / 6, 0.3)}, long, chance, air, even);
    for (let i = 0; i < long; i++) all[from + i] += one.loud * sound[i];
  }
  return all;
}

/** What is louder than an ear takes is pressed into it. */
export function held(all, drive) {
  const count = all.length;
  const block = Math.trunc(0.05 * RATE);
  let most = 0;
  for (let from = 0; from < count; from += block) {
    let sum = 0;
    for (let i = from; i < min(from + block, count); i++) sum += all[i] ** 2;
    most = max(most, sum / block);
  }
  const gain = 10 ** (drive / 20) * 0.5 / sqrt(most || 1), fades = Math.trunc(0.25 * count);
  const pressed = all.map(one => tanh(one * gain)), heard = cleared(pressed, all);
  return heard.map((one, i) => one * (i > count - fades ? cos((i - count + fades) / fades * PI / 2) ** 2 : 1));
}

/** `of`: one of MADE_OF or STRUCK. `size`: 2 is as if everything about it were twice as large. `distance`: m. `mix`: how much of each part. */
export function distant(of, {distance = NEAR, drive = 0, ...rest} = {}) {
  return held(layered(MADE_OF[of] ?? STRUCK[of], {...rest, farther: distance / NEAR, even: EVEN[of] ?? (of in STRUCK ? 0.7 : 0)}), drive);
}
