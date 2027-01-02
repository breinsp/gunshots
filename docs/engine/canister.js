// A smoke grenade: a can that comes down on earth, and what it does then.
//
// Its fuze lights with a dull pop. Then smoke pours out of a few holes: a broad, breathy rush that is strongest at first and soon settles. A real
// one sizzles around 2 to 4 kHz close by. That is turned down here: over seconds it would be static. Nothing in it rings, flutters or crackles.

import {Chance} from "./chance.js";
import {band, hump, low} from "./rockets.js";

const RATE = 44100;
const {PI, cos, exp, floor, max, min, sqrt, tanh} = Math;

const even = sound => {
  const gain = 1 / sqrt(sound.reduce((sum, one) => sum + one * one, 0) / sound.length);
  return sound.map(one => one * gain);
};
const faded = (sound, last) => sound.map((one, i) => one * (i > sound.length - last ? cos((i - sound.length + last) / last * PI / 2) ** 2 : 1));

/** The pop, and what pours out for so many `seconds`. `pop` and `rush`: how much there is of each. */
export function pours({seconds = 14, pop = 1, rush = 1, seed = 1} = {}) {
  const count = floor(seconds * RATE), chance = new Chance(seed * 67 + 7), noise = curve => even(band(chance.normal(count), curve));
  const body = noise(hump(190, 0.9)), snap = noise(f => hump(620, 1.1)(f) * low(1800)(f)), breath = noise(f => (hump(520, 1.2)(f) + 0.45 * hump(1500, 0.9)(f)) * low(3000, 2)(f)), deep = noise(hump(210, 1));
  const slow = noise(low(0.6)), one = at => 1 - exp(-at / 0.002);
  return faded(Float64Array.from({length: count}, (_, i) => {
    const at = i / RATE, since = max(at - 0.05, 0), settles = (0.3 + 0.7 * exp(-since / 0.7)) * min(1, max(0, (seconds - at) / (0.6 * seconds))) ** 0.8;
    const popped = pop * one(at) * (0.75 * body[i] * exp(-((at / 0.09) ** 1.3)) + 0.55 * snap[i] * exp(-((at / 0.035) ** 1.3)));
    return tanh(0.5 * (popped + rush * 0.4 * (1 - exp(-since / 0.06)) * settles * (1 + 0.1 * max(-2, min(2, slow[i]))) * (breath[i] + 0.5 * deep[i])));
  }), 0.5 * RATE);
}

/** It comes down on earth or grass: a short, dull knock. */
export function drops({seed = 1} = {}) {
  const count = floor(0.25 * RATE), chance = new Chance(seed * 71 + 3), noise = curve => even(band(chance.normal(count + RATE), curve)).slice(RATE / 2, RATE / 2 + count);
  const earth = noise(hump(150 * chance.one(0.9, 1.1), 0.8)), can = noise(f => hump(430 * chance.one(0.9, 1.1), 0.9)(f) * low(1600)(f));
  return faded(earth.map((one, i) => {
    const at = i / RATE;
    return tanh(0.5 * (1 - exp(-at / 0.0015)) * (one * exp(-((at / 0.055) ** 1.3)) + 0.6 * can[i] * exp(-((at / 0.022) ** 1.3))));
  }), 0.05 * RATE);
}
