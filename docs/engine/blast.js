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

/** What each is made of: layers as in distant.js. Each has a course of its own, so that one knows
 *  it without having seen it. `drive`: dB, how hard it is pressed: what is small and dry stays as it is.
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
  "Guided missile": {drive: 5, blows: 0.04, layers: [ // a hard slap with all its weight, and then the air it pushes ahead of it
    {part: "crack", loud: 14, pitch: 700, dull: 0.9, lasts: 0.011, lean: 0.1, swells: 0.0001, after: 0},
    {part: "body", loud: 9, pitch: 170, dull: 1.6, lasts: 0.03, lean: 0.3, swells: 0.0005, after: 0},
    {part: "boom", loud: 14, pitch: 50, dull: 2.1, lasts: 0.045, lean: 0.2, swells: 0.0015, after: 0},
    {part: "push", loud: 13, pitch: 42, dull: 2.1, lasts: 0.38, lean: 0.1, swells: 0.22, after: 0.2},
    {part: "push", loud: 1, pitch: 190, dull: 1.8, lasts: 0.26, lean: 0.1, swells: 0.22, after: 0.2},
  ]},
  "Rocket": {drive: 4, blows: 0.15, layers: [ // two blows: its jet, high and sharp, and then the charge
    {part: "crack", loud: 11, pitch: 1300, dull: 1, lasts: 0.007, lean: 0.1, swells: 0.0001, after: 0},
    {part: "body", loud: 2, pitch: 130, dull: 1.6, lasts: 0.04, lean: 0.3, swells: 0.001, after: 0},
    {part: "second", loud: 11, pitch: 480, dull: 1, lasts: 0.012, lean: 0.15, swells: 0.0001, after: 0.1},
    {part: "second", loud: 15, pitch: 54, dull: 2, lasts: 0.17, lean: 0.35, swells: 0.0015, after: 0.1},
    {part: "roll", loud: -1, pitch: 68, dull: 2.1, lasts: 0.32, lean: 0.3, swells: 0.1, after: 0.2},
  ]},
  "Hand grenade": {drive: 2, blows: 0.035, layers: [ // short, dry and hard, with a deep thump under it
    {part: "crack", loud: 13, pitch: 480, dull: 1.05, lasts: 0.0075, lean: 0.1, swells: 0.0001, after: 0},
    {part: "body", loud: 9, pitch: 220, dull: 1.6, lasts: 0.016, lean: 0.2, swells: 0.0003, after: 0},
    {part: "boom", loud: 16, pitch: 54, dull: 2.2, lasts: 0.055, lean: 0.2, swells: 0.001, after: 0},
    {part: "roll", loud: -8, pitch: 75, dull: 2.1, lasts: 0.14, lean: 0.3, swells: 0.03, after: 0.05},
  ]},
  "Small grenade": {drive: 0, blows: 0.03, layers: [ // a soft, low thump, round and without a crack
    {part: "boom", loud: 13, pitch: 60, dull: 2.4, lasts: 0.17, lean: 0.1, swells: 0.06, after: 0},
    {part: "body", loud: 3, pitch: 150, dull: 2.4, lasts: 0.05, lean: 0.1, swells: 0.01, after: 0},
    {part: "crack", loud: -8, pitch: 600, dull: 1.6, lasts: 0.012, lean: 0.1, swells: 0.001, after: 0},
  ]},
};

/** `of`: one of CLOSE. `size`: 2 is as if everything about it were twice as large. `mix`: how much of each part. */
export function blast(of, {drive = 0, ...rest} = {}) {
  const {layers, blows, dark = RUMBLE, drive: pressed} = CLOSE[of], all = held(layered(layers, {...rest, even: 0.6}), drive + pressed), {length} = all;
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
