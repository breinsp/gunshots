// A bullet slower than sound that goes past an ear.
//
// Without a shock all there is of it is the air it tears. That is loud only while it is close, so it is over within a few hundredths of a
// second: the farther away, the longer and the softer. On its way here it is a little brighter than on its way off.

import {Chance} from "./chance.js";
import {band, hump, low} from "./rockets.js";

const RATE = 44100;
const {PI, cos, floor, log2, max, sqrt, tanh} = Math;

export const SLOW = {"Pistol": {metres: 3.2, pitch: 620, wide: 1.25}, "Silenced rifle": {metres: 2.6, pitch: 760, wide: 1.25}, "Shot, heavy and slow": {metres: 4.4, pitch: 430, wide: 1.3}};
const CLOSEST = 0.11; // s from the beginning until it is closest

export function slowly(of, {size = 1, drive = 0, tone = 0, seed = 1} = {}) {
  const {metres, pitch, wide} = SLOW[of], chance = new Chance(seed * 59 + 3), count = floor(0.3 * RATE), noise = chance.normal(count + RATE);
  const away = metres * size ** 0.5 * chance.one(0.85, 1.2), speed = 290, mach = speed / 343;
  const torn = at => {
    const sound = band(noise, f => hump(at / size ** 0.3, wide)(f) * low(2400, 2)(f) * 10 ** (tone * log2(max(f, 30) / 600) / 20)).slice(RATE / 2, RATE / 2 + count);
    const gain = 1 / sqrt(sound.reduce((sum, one) => sum + one * one, 0) / count);
    return sound.map(one => one * gain);
  };
  const [here, off] = [torn(pitch * 1.25), torn(pitch * 0.8)], gain = 0.35 * 10 ** (drive / 20), fades = floor(0.04 * RATE);
  return here.map((one, i) => {
    const t = i / RATE - CLOSEST;
    // Where it was when it made what is heard now: sound takes its time, so it comes faster than it goes.
    const along = (speed * t - mach * sqrt((speed * t) ** 2 + (1 - mach ** 2) * away ** 2)) / (1 - mach ** 2), far = sqrt(along ** 2 + away ** 2);
    const gone = 0.5 + 0.5 * tanh(along / away), near = (away / far) ** 1.6;
    return tanh(gain * near * (sqrt(1 - gone) * one + sqrt(gone) * off[i])) * (i < fades ? 0.5 - 0.5 * cos(PI * i / fades) : 1) * (i > count - fades ? cos((i - count + fades) / fades * PI / 2) ** 2 : 1);
  });
}
