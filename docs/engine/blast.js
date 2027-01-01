// Explosions so close that one stands in them.
//
// First the wave: there at once, over within a hundredth of a second, and hardly any pitch is missing in it. Behind it the gas pushes, which is
// where its weight is, and the ground shakes. Then what it threw up comes down again, clod by clod, and the land rolls.
// Made by ear: a microphone that near only shows its own limits.

import {scattered} from "./collapse.js";
import {held, layered} from "./distant.js";

/** What each is made of: layers as in distant.js, and `clods`, rows of pieces as in collapse.js. */
export const CLOSE = {
  "Bomb": {layers: [
    {part: "crack", loud: 8, pitch: 700, dull: 0.9, lasts: 0.014, lean: 0.15, swells: 0.0001, after: 0},
    {part: "body", loud: 4, pitch: 170, dull: 1.8, lasts: 0.09, lean: 0.4, swells: 0.0008, after: 0},
    {part: "boom", loud: 9, pitch: 42, dull: 2, lasts: 0.34, lean: 0.35, swells: 0.002, after: 0},
    {part: "boom", loud: 1, pitch: 36, dull: 2, lasts: 0.5, lean: 0.3, swells: 0.08, after: 0.22},
    {part: "gas", loud: 1, pitch: 260, dull: 1.1, lasts: 0.2, lean: 0.25, swells: 0.03, after: 0},
    {part: "roll", loud: -13, pitch: 85, dull: 2, lasts: 1.5, lean: 0.5, swells: 0.3, after: 0.1},
  ], clods: [
    {part: "clods", many: 130, from: 0.5, until: 4.2, bunch: 1.5, light: 900, heavy: 110, few: 2, loud: -10, less: 15, lasts: 0.03},
  ]},
  "Artillery shell": {layers: [
    {part: "crack", loud: 9, pitch: 900, dull: 0.9, lasts: 0.011, lean: 0.15, swells: 0.0001, after: 0},
    {part: "body", loud: 4, pitch: 190, dull: 1.8, lasts: 0.07, lean: 0.4, swells: 0.0008, after: 0},
    {part: "boom", loud: 8, pitch: 52, dull: 2, lasts: 0.22, lean: 0.35, swells: 0.0015, after: 0},
    {part: "gas", loud: 1, pitch: 300, dull: 1.1, lasts: 0.15, lean: 0.25, swells: 0.03, after: 0},
    {part: "roll", loud: -12, pitch: 95, dull: 2, lasts: 0.9, lean: 0.5, swells: 0.2, after: 0.08},
  ], clods: [
    {part: "clods", many: 80, from: 0.35, until: 2.8, bunch: 1.5, light: 1000, heavy: 130, few: 2, loud: -10, less: 15, lasts: 0.025},
  ]},
  "Guided missile": {layers: [ // a hollow charge: harder, and little earth
    {part: "crack", loud: 11, pitch: 1100, dull: 0.8, lasts: 0.012, lean: 0.15, swells: 0.0001, after: 0},
    {part: "body", loud: 6, pitch: 200, dull: 1.7, lasts: 0.08, lean: 0.4, swells: 0.0006, after: 0},
    {part: "boom", loud: 8, pitch: 48, dull: 2, lasts: 0.25, lean: 0.35, swells: 0.0015, after: 0},
    {part: "boom", loud: -1, pitch: 60, dull: 1.8, lasts: 0.28, lean: 0.3, swells: 0.05, after: 0.16},
    {part: "gas", loud: 2, pitch: 320, dull: 1.1, lasts: 0.17, lean: 0.25, swells: 0.03, after: 0},
    {part: "roll", loud: -12, pitch: 100, dull: 2, lasts: 0.9, lean: 0.5, swells: 0.2, after: 0.08},
  ], clods: [
    {part: "clods", many: 35, from: 0.35, until: 2.4, bunch: 1.5, light: 1000, heavy: 160, few: 2, loud: -12, less: 14, lasts: 0.025},
  ]},
  "Rocket": {layers: [
    {part: "crack", loud: 11, pitch: 1200, dull: 0.8, lasts: 0.01, lean: 0.15, swells: 0.0001, after: 0},
    {part: "body", loud: 5, pitch: 220, dull: 1.7, lasts: 0.06, lean: 0.4, swells: 0.0006, after: 0},
    {part: "boom", loud: 7, pitch: 60, dull: 2, lasts: 0.17, lean: 0.35, swells: 0.0012, after: 0},
    {part: "gas", loud: 1, pitch: 340, dull: 1.1, lasts: 0.13, lean: 0.25, swells: 0.03, after: 0},
    {part: "roll", loud: -12, pitch: 110, dull: 2, lasts: 0.7, lean: 0.5, swells: 0.15, after: 0.06},
  ], clods: [
    {part: "clods", many: 40, from: 0.3, until: 2, bunch: 1.5, light: 1100, heavy: 170, few: 2, loud: -12, less: 14, lasts: 0.02},
  ]},
  "Hand grenade": {layers: [
    {part: "crack", loud: 11, pitch: 1400, dull: 0.8, lasts: 0.008, lean: 0.15, swells: 0.0001, after: 0},
    {part: "body", loud: 4, pitch: 260, dull: 1.7, lasts: 0.04, lean: 0.4, swells: 0.0005, after: 0},
    {part: "boom", loud: 5, pitch: 80, dull: 2, lasts: 0.1, lean: 0.35, swells: 0.001, after: 0},
    {part: "gas", loud: -1, pitch: 420, dull: 1.1, lasts: 0.09, lean: 0.25, swells: 0.03, after: 0},
    {part: "roll", loud: -13, pitch: 130, dull: 2, lasts: 0.45, lean: 0.5, swells: 0.1, after: 0.04},
  ], clods: [
    {part: "clods", many: 28, from: 0.25, until: 1.5, bunch: 1.5, light: 1200, heavy: 220, few: 2, loud: -14, less: 13, lasts: 0.018},
  ]},
  "Small grenade": {layers: [
    {part: "crack", loud: 11, pitch: 1500, dull: 0.9, lasts: 0.007, lean: 0.15, swells: 0.0001, after: 0},
    {part: "body", loud: 5, pitch: 240, dull: 1.8, lasts: 0.045, lean: 0.4, swells: 0.0005, after: 0},
    {part: "boom", loud: 6, pitch: 70, dull: 2, lasts: 0.12, lean: 0.35, swells: 0.001, after: 0},
    {part: "gas", loud: -1, pitch: 380, dull: 1.1, lasts: 0.1, lean: 0.25, swells: 0.03, after: 0},
    {part: "roll", loud: -13, pitch: 120, dull: 2, lasts: 0.5, lean: 0.5, swells: 0.1, after: 0.04},
  ], clods: [
    {part: "clods", many: 34, from: 0.25, until: 1.7, bunch: 1.5, light: 1100, heavy: 200, few: 2, loud: -14, less: 13, lasts: 0.02},
  ]},
};

/** `of`: one of CLOSE. `size`: 2 is as if everything about it were twice as large. `mix`: how much of each part. */
export function blast(of, {drive = 0, ...rest} = {}) {
  const {layers, clods} = CLOSE[of], all = layered(layers, {...rest, even: 0.5}), falls = scattered(clods, {...rest, seconds: all.length / 44100});
  // A lone piece is 0 dB where a layer is: both are noise as loud as any other.
  for (let i = 0; i < all.length; i++) all[i] += falls[i] ?? 0;
  return held(all, drive);
}
