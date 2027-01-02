// Explosions so close that one stands in them.
//
// First the wave: there at once, over within a hundredth of a second, and hardly any pitch is missing in it. Behind it the gas pushes, which is
// where its weight is, and the ground shakes, and the land rolls. After the blow there is nothing but a low, even rumble: no earth that comes
// down, no splinters, nothing small and bright, which only sparkles.
// Made by ear: a microphone that near only shows its own limits.

import {held, layered} from "./distant.js";
import {backward, forward, roomFor} from "./fft.js";

const RATE = 44100;
const RUMBLE = 450; // Hz: after the blow there is next to nothing above it

/** What each is made of: layers as in distant.js. Each is one single blow of noise,
 *  broad at first and darker by the moment: where its middle is gone at once, a click and a thump are left, and that is a toy drum. `drive`: dB, how hard it is pressed: what is small and dry stays as it is.
 *  `blows`: s, how long there is something bright in it, and
 *  `dark`: Hz, where what comes after that ends. A bomb is as dark by itself. */
export const CLOSE = {
  "Bomb": {drive: 7, layers: [ // a huge, slow blow, a second one from the ground, and a long roll
    {part: "crack", loud: 9, pitch: 260, dull: 1.1, lasts: 0.035, lean: 0.2, swells: 0.001, after: 0},
    {part: "boom", loud: 11, pitch: 38, dull: 2.1, lasts: 0.55, lean: 0.35, swells: 0.012, after: 0},
    {part: "body", loud: 6, pitch: 110, dull: 1.8, lasts: 0.3, lean: 0.4, swells: 0.008, after: 0},
    {part: "later", loud: 5, pitch: 42, dull: 2, lasts: 0.7, lean: 0.35, swells: 0.12, after: 0.55},
    {part: "roll", loud: -4, pitch: 75, dull: 1.9, lasts: 2.2, lean: 0.4, swells: 0.6, after: 0.4},
    {part: "later", loud: -2, pitch: 52, dull: 2.1, lasts: 0.5, lean: 0.4, swells: 0.15, after: 1.3, times: 5, within: 4},
  ]},
  "Artillery shell": {drive: 6, blows: 0.05, dark: 800, layers: [ // heavy, and it tears: many cracks at once
    {part: "crack", loud: 7, pitch: 620, dull: 0.9, lasts: 0.012, lean: 0.15, swells: 0.0001, after: 0},
    {part: "tear", loud: 6, pitch: 330, dull: 1.6, lasts: 0.018, lean: 0.2, swells: 0.0015, after: 0.014, times: 26, within: 0.34},
    {part: "boom", loud: 13, pitch: 46, dull: 2, lasts: 0.28, lean: 0.35, swells: 0.002, after: 0},
    {part: "later", loud: -3, pitch: 50, dull: 2.2, lasts: 0.35, lean: 0.3, swells: 0.12, after: 0.45},
    {part: "roll", loud: -7, pitch: 66, dull: 2.1, lasts: 0.7, lean: 0.35, swells: 0.3, after: 0.3},
  ]},
  "Tank shell": {drive: 7, blows: 0.05, dark: 600, layers: [ // wide and slow, and it rolls for seconds
    {part: "crack", loud: 7, pitch: 300, dull: 1.2, lasts: 0.03, lean: 0.2, swells: 0.0006, after: 0},
    {part: "body", loud: 9, pitch: 130, dull: 1.6, lasts: 0.27, lean: 0.35, swells: 0.005, after: 0},
    {part: "boom", loud: 14, pitch: 42, dull: 2, lasts: 0.42, lean: 0.35, swells: 0.006, after: 0},
    {part: "roll", loud: 3, pitch: 62, dull: 1.8, lasts: 1.1, lean: 0.35, swells: 0.3, after: 0.25},
  ]},
  "Ammunition": {drive: 9, blows: 0.06, dark: 600, layers: [ // all that a tank carries goes up: one blow into the next, and the land rolls for seconds
    {part: "crack", loud: 13, pitch: 340, dull: 1.1, lasts: 0.04, lean: 0.2, swells: 0.0005, after: 0},
    {part: "body", loud: 15, pitch: 165, dull: 1.6, lasts: 0.38, lean: 0.35, swells: 0.004, after: 0},
    {part: "boom", loud: 15, pitch: 36, dull: 2, lasts: 0.6, lean: 0.35, swells: 0.005, after: 0},
    {part: "later", loud: 12.5, pitch: 44, dull: 1.8, lasts: 0.5, lean: 0.35, swells: 0.02, after: 0.32},
    {part: "later", loud: 12, pitch: 90, dull: 1.7, lasts: 0.45, lean: 0.35, swells: 0.03, after: 0.85},
    {part: "later", loud: 4, pitch: 62, dull: 1.8, lasts: 0.35, lean: 0.35, swells: 0.05, after: 1.3, times: 5, within: 2.2},
    {part: "roll", loud: 5, pitch: 58, dull: 1.8, lasts: 2.2, lean: 0.35, swells: 0.5, after: 0.4},
  ]},
  "Fuel": {drive: 7, blows: 0.05, dark: 700, layers: [ // a truck: a soft, heavy blow, and the fire rolls up
    {part: "crack", loud: 5, pitch: 340, dull: 1.2, lasts: 0.02, lean: 0.2, swells: 0.0008, after: 0},
    {part: "body", loud: 9, pitch: 170, dull: 1.6, lasts: 0.24, lean: 0.35, swells: 0.006, after: 0},
    {part: "boom", loud: 12, pitch: 56, dull: 2, lasts: 0.26, lean: 0.35, swells: 0.005, after: 0},
    {part: "fire", loud: 7, pitch: 110, dull: 1.8, lasts: 0.45, lean: 0.35, swells: 0.12, after: 0.16},
    {part: "roll", loud: -1, pitch: 75, dull: 1.9, lasts: 0.8, lean: 0.35, swells: 0.3, after: 0.3},
  ]},
  "Guided missile": {drive: 6, blows: 0.05, dark: 700, layers: [ // as heavy as a shell, but it roars where that one tears
    {part: "crack", loud: 7, pitch: 560, dull: 1, lasts: 0.014, lean: 0.15, swells: 0.0001, after: 0},
    {part: "body", loud: 4, pitch: 240, dull: 1.5, lasts: 0.17, lean: 0.35, swells: 0.003, after: 0},
    {part: "boom", loud: 13, pitch: 50, dull: 1.8, lasts: 0.19, lean: 0.35, swells: 0.002, after: 0},
    {part: "roll", loud: 6, pitch: 78, dull: 1.45, lasts: 0.85, lean: 0.35, swells: 0.16, after: 0.03},
  ]},
  "Rocket": {drive: 6, blows: 0.045, dark: 850, layers: [ // a lighter shell, and harder
    {part: "crack", loud: 9, pitch: 680, dull: 1, lasts: 0.012, lean: 0.15, swells: 0.0001, after: 0},
    {part: "tear", loud: 11, pitch: 440, dull: 1.4, lasts: 0.017, lean: 0.2, swells: 0.0015, after: 0.012, times: 18, within: 0.2},
    {part: "boom", loud: 13, pitch: 56, dull: 1.8, lasts: 0.15, lean: 0.35, swells: 0.0015, after: 0},
    {part: "roll", loud: -3, pitch: 95, dull: 1.8, lasts: 0.38, lean: 0.4, swells: 0.12, after: 0.08},
  ]},
  "Hand grenade": {drive: 4, blows: 0.04, dark: 950, layers: [ // short and hard
    {part: "crack", loud: 10, pitch: 620, dull: 1.05, lasts: 0.011, lean: 0.15, swells: 0.0001, after: 0},
    {part: "body", loud: 7, pitch: 300, dull: 1.4, lasts: 0.045, lean: 0.3, swells: 0.001, after: 0},
    {part: "boom", loud: 11, pitch: 76, dull: 1.7, lasts: 0.075, lean: 0.35, swells: 0.001, after: 0},
    {part: "roll", loud: -7, pitch: 130, dull: 1.6, lasts: 0.2, lean: 0.4, swells: 0.05, after: 0.04},
  ]},
  "Small grenade": {drive: 2, blows: 0.04, dark: 650, layers: [ // the same, lighter and softer
    {part: "crack", loud: -4, pitch: 380, dull: 1.6, lasts: 0.014, lean: 0.15, swells: 0.001, after: 0},
    {part: "body", loud: 4, pitch: 170, dull: 1.7, lasts: 0.07, lean: 0.3, swells: 0.006, after: 0},
    {part: "boom", loud: 10, pitch: 66, dull: 1.8, lasts: 0.09, lean: 0.35, swells: 0.006, after: 0},
    {part: "roll", loud: -2, pitch: 90, dull: 1.7, lasts: 0.3, lean: 0.4, swells: 0.06, after: 0.03},
  ]},
};

/** The same charge, heard from `distance` m off. It stays what it is, or one would hear where the one sound takes over from the other: only
 *  its front is smeared by the way, what is bright gets weaker, and the land has more to say. */
function away(layers, distance) {
  const far = Math.min(distance / 400, 2.5);
  return layers.map(one => one.part === "crack" ? {...one, loud: one.loud - 5 * far, swells: one.swells + 0.002 * far, pitch: one.pitch / (1 + 0.5 * far)}
    : one.part === "tear" ? {...one, swells: one.swells + 0.003 * far, lasts: one.lasts * (1 + 0.5 * far)}
    : one.part === "roll" || one.part === "later" ? {...one, loud: one.loud + 1.5 * far, lasts: one.lasts * (1 + 0.15 * far)} : {...one, loud: one.loud - 1.2 * far, swells: one.swells + 0.003 * far});
}

/** `of`: one of CLOSE. `size`: 2 is as if everything about it were twice as large. `mix`: how much of each part. `distance`: m. */
export function blast(of, {drive = 0, distance = 0, ...rest} = {}) {
  const {layers: near, blows, dark: ends = RUMBLE, drive: pressed} = CLOSE[of], layers = distance ? away(near, distance) : near, dark = ends / (1 + distance / 1600), all = held(layered(layers, {...rest, even: 0.6}), drive + pressed), {length} = all;
  if (!blows) return all;
  const size = roomFor(length + 2000), low = forward(all, size), until = blows * (rest.size ?? 1) ** 0.3, over = 0.03;
  for (let k = 0; k <= size / 2; k++) {
    const gain = 1 / Math.sqrt(1 + (k * RATE / size / dark) ** 14);
    low.re[k] *= gain;
    low.im[k] *= gain;
  }
  return backward(low, length).map((one, i) => {
    const bright = Math.min(Math.max((until + over - i / RATE) / over, 0), 1);
    return one + (all[i] - one) * bright * bright * (3 - 2 * bright);
  });
}
