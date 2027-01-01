// Explosions so close that one stands in them.
//
// First the wave: there at once, over within a hundredth of a second, and hardly any pitch is missing in it. Behind it the gas pushes, which is
// where its weight is, and the ground shakes. Then what it threw up comes down again, clod by clod, and the land rolls.
// Made by ear: a microphone that near only shows its own limits.

import {scattered} from "./collapse.js";
import {held, layered} from "./distant.js";

/** What each is made of: layers as in distant.js, and `clods`, rows of pieces as in collapse.js. Each has a course of its own, so that one knows
 *  it without having seen it. `drive`: dB, how hard it is pressed: what is small and dry stays as it is. */
export const CLOSE = {
  "Bomb": {drive: 7, layers: [ // a huge, slow blow, a second one from the ground, and a long roll
    {part: "crack", loud: 9, pitch: 260, dull: 1.1, lasts: 0.035, lean: 0.2, swells: 0.001, after: 0},
    {part: "boom", loud: 11, pitch: 38, dull: 2.1, lasts: 0.55, lean: 0.35, swells: 0.012, after: 0},
    {part: "body", loud: 6, pitch: 110, dull: 1.8, lasts: 0.3, lean: 0.4, swells: 0.008, after: 0},
    {part: "later", loud: 5, pitch: 42, dull: 2, lasts: 0.7, lean: 0.35, swells: 0.12, after: 0.55},
    {part: "roll", loud: -4, pitch: 75, dull: 1.9, lasts: 2.2, lean: 0.4, swells: 0.6, after: 0.4},
    {part: "later", loud: -2, pitch: 52, dull: 2.1, lasts: 0.5, lean: 0.4, swells: 0.15, after: 1.3, times: 5, within: 4},
  ]},
  "Artillery shell": {drive: 6, layers: [ // heavy, and it tears: many cracks at once, and then the earth comes down
    {part: "crack", loud: 7, pitch: 620, dull: 0.9, lasts: 0.012, lean: 0.15, swells: 0.0001, after: 0},
    {part: "tear", loud: 6, pitch: 430, dull: 1.1, lasts: 0.016, lean: 0.2, swells: 0.0006, after: 0.014, times: 26, within: 0.34},
    {part: "boom", loud: 11, pitch: 58, dull: 1.9, lasts: 0.2, lean: 0.35, swells: 0.002, after: 0},
  ], clods: [
    {part: "clods", many: 75, from: 0.55, until: 2.9, bunch: 1.25, light: 620, heavy: 105, few: 1.5, loud: 3, less: 15, lasts: 0.028},
  ]},
  "Guided missile": {drive: 3, layers: [ // a hard slap, a moment of nothing, and then the air it pushes ahead of it
    {part: "crack", loud: 14, pitch: 700, dull: 0.9, lasts: 0.011, lean: 0.1, swells: 0.0001, after: 0},
    {part: "body", loud: 11, pitch: 190, dull: 1.6, lasts: 0.028, lean: 0.3, swells: 0.0005, after: 0},
    {part: "push", loud: 10, pitch: 80, dull: 1.6, lasts: 0.27, lean: 0.1, swells: 0.2, after: 0.09},
    {part: "push", loud: 1, pitch: 420, dull: 1.4, lasts: 0.24, lean: 0.1, swells: 0.2, after: 0.09},
  ]},
  "Rocket": {drive: 3, layers: [ // two blows: its jet, high and sharp, and then the charge
    {part: "crack", loud: 11, pitch: 1300, dull: 1, lasts: 0.007, lean: 0.1, swells: 0.0001, after: 0},
    {part: "body", loud: -3, pitch: 260, dull: 1.5, lasts: 0.05, lean: 0.3, swells: 0.001, after: 0},
    {part: "second", loud: 12, pitch: 560, dull: 0.9, lasts: 0.012, lean: 0.15, swells: 0.0001, after: 0.1},
    {part: "second", loud: 9, pitch: 125, dull: 1.8, lasts: 0.075, lean: 0.35, swells: 0.0008, after: 0.1},
    {part: "roll", loud: -12, pitch: 190, dull: 1.7, lasts: 0.28, lean: 0.4, swells: 0.05, after: 0.14},
  ]},
  "Hand grenade": {drive: 0, layers: [ // short, dry and hard: 15 dB down after a fiftieth of a second, 30 after a tenth, as real ones are
    {part: "crack", loud: 13, pitch: 480, dull: 1.05, lasts: 0.0075, lean: 0.1, swells: 0.0001, after: 0},
    {part: "body", loud: 11, pitch: 250, dull: 1.6, lasts: 0.016, lean: 0.2, swells: 0.0003, after: 0},
    {part: "boom", loud: 4, pitch: 105, dull: 1.8, lasts: 0.03, lean: 0.2, swells: 0.0008, after: 0},
    {part: "roll", loud: -16, pitch: 300, dull: 1.5, lasts: 0.11, lean: 0.3, swells: 0.01, after: 0.015},
  ]},
  "Small grenade": {drive: 0, layers: [ // a light pop, round and without a crack, and a handful of earth
    {part: "boom", loud: 8, pitch: 150, dull: 2.6, lasts: 0.05, lean: 0.1, swells: 0.03, after: 0},
    {part: "crack", loud: -9, pitch: 600, dull: 1.6, lasts: 0.012, lean: 0.1, swells: 0.001, after: 0},
    {part: "roll", loud: -12, pitch: 150, dull: 2.2, lasts: 0.16, lean: 0.3, swells: 0.03, after: 0.03},
  ], clods: [
    {part: "clods", many: 11, from: 0.28, until: 0.95, bunch: 1.2, light: 700, heavy: 260, few: 1.5, loud: -3, less: 9, lasts: 0.016},
  ]},
};

/** `of`: one of CLOSE. `size`: 2 is as if everything about it were twice as large. `mix`: how much of each part. */
export function blast(of, {drive = 0, ...rest} = {}) {
  const {layers, clods, drive: pressed} = CLOSE[of], all = layered(layers, {...rest, even: 0.6});
  // A lone piece is 0 dB where a layer is: both are noise as loud as any other.
  if (clods) scattered(clods, {...rest, seconds: all.length / 44100}).forEach((one, i) => all[i] += one);
  return held(all, drive + pressed);
}
