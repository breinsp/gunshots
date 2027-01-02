// Single shots of heavy machine guns, made to be played in a row: one hard blow each that is over before the next one comes, so that a
// burst hammers and doesn't smear into a roar. Between two of them one hears the bolt slam. Measured against real ones: all of it is there for
// 25 to 35 ms, 40 ms in it is 8 dB down, and after 90 ms 15 dB or more.

import {held, layered} from "./distant.js";

/** What each is like. `bite`: Hz, where it cracks. `body`: Hz. `weight`: Hz, what one feels. `holds`: how long it stays. `slam`: s after the shot, and how loud (dB). */
export const HEAVY = {
  ".50": {bite: 1500, body: 420, weight: 68, holds: 1, slam: [0.056, 0]},
  "12.7 mm": {bite: 1900, body: 520, weight: 76, holds: 0.85, slam: [0.044, 1]}, // faster, and barks more
  "14.5 mm": {bite: 1200, body: 330, weight: 55, holds: 1.35, slam: [0.07, 3]}, // the heaviest of them
  "12.7 mm, four barrels": {bite: 1700, body: 460, weight: 80, holds: 0.6, slam: [0.03, -60]}, // twenty a second: they turn, and nothing slams
};

// From where one hears it: how loud each part is (dB), how hard it is pressed, and for how long the land goes on after the last one.
const HEARD = {
  gunner: {crack: 17, bark: 16.5, punch: 15, weight: 13, slam: 3, roll: -9, rolls: 0.16, drive: 9, blunt: 1},
  near: {crack: 18, bark: 17, punch: 13.5, weight: 11.5, slam: -5, roll: -8, rolls: 0.25, drive: 8, blunt: 1},
  far: {crack: 8, bark: 15, punch: 14, weight: 11, slam: -60, roll: -3, rolls: 0.5, drive: 6, blunt: 2},
};
export const FROM = Object.keys(HEARD);

/** `of`: one of HEAVY. `from`: one of FROM. */
export function heavy(of, {from = "near", seed = 1, seconds = 1.2, drive = 0, tone = 0, mix = {}} = {}) {
  const {bite, body, weight, holds, slam: [later, hard]} = HEAVY[of], heard = HEARD[from], {blunt} = heard;
  return held(layered([
    {part: "crack", loud: heard.crack, pitch: bite / blunt, dull: 0.85, lasts: 0.0075 * blunt, lean: 0.1, swells: 0.0001 * blunt, after: 0},
    {part: "bark", loud: heard.bark, pitch: body / blunt ** 0.4, dull: 1.3, lasts: 0.0155 * holds, lean: 0.12, swells: 0.0004 * blunt, after: 0},
    {part: "punch", loud: heard.punch, pitch: 2.1 * weight, dull: 1.9, lasts: 0.021 * holds, lean: 0.12, swells: 0.0008 * blunt, after: 0},
    {part: "weight", loud: heard.weight, pitch: weight, dull: 2.2, lasts: 0.027 * holds, lean: 0.12, swells: 0.0015, after: 0},
    {part: "slam", loud: heard.slam + hard, pitch: 620, dull: 1.3, lasts: 0.005, lean: 0.1, swells: 0.0004, after: later},
    {part: "slam", loud: heard.slam + hard - 3, pitch: 210, dull: 1.7, lasts: 0.011, lean: 0.1, swells: 0.0008, after: later + 0.004},
    {part: "roll", loud: heard.roll, pitch: 150 * (weight / 68), dull: 1.7, lasts: heard.rolls * holds ** 0.5, lean: 0.35, swells: 0.03, after: 0.02},
  ].filter(one => one.loud > -40), {seed, seconds, tone, mix, even: 0.6}), heard.drive + drive);
}
