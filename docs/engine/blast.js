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
 *  broad at first and darker by the moment: a low tone with a crack on top would be a toy drum. `drive`: dB, how hard it is pressed: what is small and dry stays as it is.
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
  "Artillery shell": {drive: 6, blows: 0.07, dark: 800, layers: [ // one blow, broad at first and darker by the moment, and it tears
    {part: "blow", loud: 10, pitch: 50, dull: 0.85, lasts: 0.12, lean: 0.8, swells: 0.0001, after: 0},
    {part: "tear", loud: 0, pitch: 210, dull: 1.3, lasts: 0.024, lean: 0.3, swells: 0.006, after: 0.02, times: 44, within: 0.34},
    {part: "roll", loud: 0, pitch: 66, dull: 1.6, lasts: 0.6, lean: 0.5, swells: 0.12, after: 0.05},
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
