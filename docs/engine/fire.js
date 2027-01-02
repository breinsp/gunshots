// Something large that burns: fuel, rubber and paint in a hull.
//
// What is heard of it from a few metres away is air that rushes into it and gas that roars out, deep and uneven, as the flames lean over and
// stand up again. A wood fire crackles on top of that, which is left out: over a minute it would be nothing but static.

import {Chance} from "./chance.js";
import {band, hump, low} from "./rockets.js";

const COUNT = 2 ** 19, {max, sqrt, tanh} = Math; // some twelve seconds

const even = sound => {
  const gain = 1 / sqrt(sound.reduce((sum, one) => sum + one * one, 0) / sound.length);
  return sound.map(one => one * gain);
};

/** It begins as it ends, so it can go round and round. */
export function burns({size = 1, seed = 1} = {}) {
  const chance = new Chance(seed * 79 + 13), noise = curve => even(band(chance.normal(COUNT), curve)), by = size ** 0.4;
  const sways = (hertz, much) => noise(low(hertz)).map(one => max(0.25, 1 + much * one));
  const [deep, roar, air] = [noise(hump(75 / by, 1.1)), noise(hump(230 / by, 1)), noise(f => hump(620 / by, 1.1)(f) * low(2200, 2)(f))];
  const [slow, laps, gusts] = [sways(0.5, 0.14), sways(1.6, 0.2), sways(2.4, 0.22)];
  return even(deep.map((one, i) => slow[i] * (one + 0.95 * laps[i] * roar[i] + 0.55 * gusts[i] * laps[i] * air[i]))).map(one => tanh(0.24 * one));
}
