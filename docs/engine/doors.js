// Doors, gates, switches and the key of a radio.
//
// A door is a board that is struck: it swings in hundreds of ways at once, none of them a note of its own, and wood stops them within a
// few hundredths of a second. Iron of a latch swings faster and is held tight, so all that is left of it is a click. What turns or slides
// sticks and slips, dozens of times a second, and each slip is a small blow.

import {Chance} from "./chance.js";

const RATE = 44100;
const {PI, abs, cos, exp, floor, log, max, min, sin, sqrt, tanh} = Math;

/** What is struck: from which pitch to which it swings (Hz), in how many `ways`, how long those of 200 Hz last (s) and how much sooner the
 *  faster ones stop (`lean`), how much weaker each octave is (`falls`, dB), and how long the blow itself takes (s): the longer, the duller. */
const STRUCK = {
  "door": {from: 70, until: 4200, ways: 220, lasts: 0.045, lean: 0.6, falls: 1.7, blow: 0.0007},
  "gate": {from: 45, until: 3400, ways: 260, lasts: 0.075, lean: 0.65, falls: 1.7, blow: 0.001},
  "latch": {from: 480, until: 5200, ways: 90, lasts: 0.011, lean: 0.45, falls: 1.2, blow: 0.0003},
  "bolt": {from: 260, until: 3600, ways: 110, lasts: 0.026, lean: 0.6, falls: 1.8, blow: 0.0006},
  "button": {from: 700, until: 7500, ways: 70, lasts: 0.0045, lean: 0.35, falls: 0.4, blow: 0.00012},
  "loudspeaker": {from: 260, until: 2300, ways: 80, lasts: 0.011, lean: 0.5, falls: 2.5, blow: 0.0005}, // a small one
};

/** What happens one after the other. `at`: s. Either one blow on something (`what`, `loud` in dB), or a row of slips `until` a time, `each`
 *  so many seconds, which swells and ends. `deep`: how much lower than usual it swings. */
export const HINGED = {
  "Door that opens": [
    {part: "latch", what: "latch", at: 0.02, loud: -9}, {part: "latch", what: "latch", at: 0.075, loud: -3}, {part: "blow", what: "door", at: 0.082, loud: -4},
    {part: "hinge", what: "door", at: 0.13, until: 0.62, each: 0.011, loud: -21},
    {part: "blow", what: "door", at: 0.56, loud: -14, deep: 1.1},
  ],
  "Door that closes": [
    {part: "hinge", what: "door", at: 0.02, until: 0.3, each: 0.012, loud: -24},
    {part: "blow", what: "door", at: 0.34, loud: 3}, {part: "latch", what: "latch", at: 0.346, loud: -5}, {part: "blow", what: "door", at: 0.372, loud: -7, deep: 0.8},
    {part: "latch", what: "latch", at: 0.392, loud: -9}, {part: "blow", what: "door", at: 0.43, loud: -16, deep: 0.8},
  ],
  "Gate that opens": [
    {part: "latch", what: "bolt", at: 0.02, until: 0.2, each: 0.007, loud: -15}, {part: "latch", what: "bolt", at: 0.215, loud: 0}, {part: "blow", what: "gate", at: 0.22, loud: -3},
    {part: "hinge", what: "gate", at: 0.3, until: 1.2, each: 0.017, loud: -20},
    {part: "blow", what: "gate", at: 1.12, loud: -10},
  ],
  "Gate that closes": [
    {part: "hinge", what: "gate", at: 0.02, until: 0.48, each: 0.018, loud: -22},
    {part: "blow", what: "gate", at: 0.52, loud: 4}, {part: "latch", what: "bolt", at: 0.53, loud: -8}, {part: "blow", what: "gate", at: 0.585, loud: -5, deep: 0.85},
    {part: "latch", what: "bolt", at: 0.66, until: 0.78, each: 0.007, loud: -17}, {part: "latch", what: "bolt", at: 0.8, loud: -3}, {part: "blow", what: "gate", at: 0.803, loud: -11},
  ],
  "Switch, on": [{part: "latch", what: "button", at: 0.01, loud: -9}, {part: "latch", what: "button", at: 0.021, loud: 0, deep: 0.85}],
  "Switch, off": [{part: "latch", what: "button", at: 0.01, loud: -2, deep: 0.72}, {part: "latch", what: "button", at: 0.0165, loud: -8, deep: 0.9}],
  "Radio key, pressed": [{part: "latch", what: "button", at: 0.008, loud: -14, deep: 0.6}, {part: "blow", what: "loudspeaker", at: 0.018, loud: -3}, {part: "blow", what: "loudspeaker", at: 0.048, loud: -11, deep: 0.85}],
  "Radio key, let go": [{part: "blow", what: "loudspeaker", at: 0.008, loud: -5, deep: 0.9}, {part: "latch", what: "button", at: 0.03, loud: -15, deep: 0.55}, {part: "blow", what: "loudspeaker", at: 0.062, loud: -4, deep: 0.75}],
};

/** One blow on `what`, as it rings out: a sum of all the ways it swings. */
function struck({from, until, ways, lasts, lean, falls, blow}, lower, chance) {
  const count = floor(RATE * lasts * 7 * (200 / from) ** lean), sound = new Float64Array(count), octave = log(until / from);
  for (let n = 0; n < ways; n++) {
    // Evenly spread over the pitches, so that no one of them stands out.
    const pitch = lower * from * exp(octave * (n + chance.next()) / ways), over = lasts * (200 / pitch) ** lean * chance.one(0.7, 1.3);
    const loud = 10 ** (-falls * log(pitch / from) / log(2) / 20) * chance.one(0.75, 1.25) * exp(-0.5 * (pitch * blow) ** 2), turned = chance.one(0, 2 * PI);
    const turn = 2 * PI * pitch / RATE, long = min(count, floor(over * 7 * RATE));
    for (let i = 0; i < long; i++) sound[i] += loud * exp(-i / RATE / over) * sin(turn * i + turned);
  }
  let sum = 0;
  const first = min(count, floor(0.03 * RATE)), rise = max(1, floor(blow * RATE));
  for (let i = 0; i < first; i++) sum += sound[i] ** 2;
  const gain = sqrt(0.03 * RATE / sum);
  return sound.map((one, i) => one * gain * min(1, i / rise));
}

/** `of`: one of HINGED. `size`: 2 is one twice as heavy, deeper and slower. `mix`: how much of the latch, the hinge and the blows. */
export function hinged(of, {size = 1, drive = 0, tone = 0, mix = {}, seed = 1} = {}) {
  const chance = new Chance(seed * 53 + 17), rows = HINGED[of], slower = size ** 0.3, lower = 2 ** (tone / 12) / size ** 0.4;
  const last = max(...rows.map(one => one.until ?? one.at)) * slower + (/^(Switch|Radio)/.test(of) ? 0.09 : 0.45);
  const count = floor(last * RATE), all = new Float64Array(count);
  const add = (sound, at, loud) => {
    const from = floor(at * RATE);
    for (let i = 0; i < sound.length && from + i < count; i++) all[from + i] += loud * sound[i];
  };
  for (const {part, what, at, until, each, loud, deep = 1} of rows) {
    const much = (mix[part] ?? 1) * 10 ** ((loud + chance.one(-1.5, 1.5)) / 20), low = lower * deep * chance.one(0.94, 1.06), moved = at * chance.one(0.97, 1.03) * slower;
    if (!(much > 0)) continue;
    if (!until) {
      add(struck(STRUCK[what], low, chance), moved, much);
      continue;
    }
    const slips = [1, 2, 3, 4, 5].map(() => struck(STRUCK[what], low * 1.25, chance)), ends = until * slower;
    for (let now = moved; now < ends; now += each * chance.one(0.45, 1.55)) {
      const gone = (now - moved) / (ends - moved);
      add(slips[floor(chance.next() * 5)], now, much * sin(PI * gone ** 0.8) * chance.one(0.5, 1.2));
    }
  }
  const gain = 0.3 * 10 ** (drive / 20), fades = floor(0.06 * RATE);
  return all.map((one, i) => tanh(one * gain) * (i > count - fades ? cos((i - count + fades) / fades * PI / 2) ** 2 : 1));
}
