import test from "node:test";
import assert from "node:assert/strict";
import {forward, roomFor} from "../docs/engine/fft.js";
import {RATE} from "../docs/engine/sound.js";
import {make} from "../docs/engine/make.js";
import {heldTo} from "../docs/engine/settings.js";

const fired = (from, more = {}) => make(heldTo({kind: "gun", from, seconds: 0.8, ...more}));

/** dB, a full file being 0: how loud the pitches from `low` to `high` Hz are between two moments (ms). */
function loudness({sides: [side]}, from, to, low = 20, high = 20000) {
  const piece = Float64Array.from(side.subarray(from * RATE / 1000, to * RATE / 1000)), size = roomFor(4 * piece.length);
  const {re, im} = forward(piece, size);
  let sum = 0;
  for (let k = Math.ceil(low * size / RATE); k < high * size / RATE; k++) sum += re[k] ** 2 + im[k] ** 2;
  return 10 * Math.log10(2 * sum / size / piece.length);
}

/** ms until it is and stays 20 dB below its loudest. */
function over(sound) {
  const levels = Array.from({length: 78}, (_, i) => loudness(sound, 10 * i, 10 * i + 20)), loudest = Math.max(...levels);
  return 10 * (levels.findLastIndex(level => level > loudest - 20) + 1);
}

const pistol = fired("Pistol, 9 mm");
for (const from of ["Heavy pistol, .44 Magnum", "Marksman rifle, 7.62×51", "Hunting rifle, .300 Magnum", "Heavy rifle, .50, with a brake"]) {
  test(`${from}: booms deeper than a small pistol, but cracks and hits all the same`, () => {
    const big = fired(from);
    const crack = loudness(big, 0, 40, 2000, 8000) - loudness(pistol, 0, 40, 2000, 8000); // the blast comes some 10 ms in
    assert.ok(crack > -4, `its crack is ${-crack} dB below the pistol's`);
    const boom = loudness(big, 60, 250, 30, 250) - loudness(pistol, 60, 250, 30, 250);
    assert.ok(boom > 6, `only ${boom} dB more boom than the pistol`);
    assert.ok(loudness(big, 10, 40) < -2, "it is nothing but ceiling"); // 0 would be a square wave
    assert.ok(over(big) <= 650, `it drags on for ${over(big)} ms`); // recorded rifles take 340 to 650
  });
}

test("the crack of a big gun is lost on the way, its boom is not", () => {
  const crack = distance => {
    const sound = fired("Heavy rifle, .50, with a brake", {listener: "other", distance});
    return loudness(sound, 0, 100, 2000, 8000) - loudness(sound, 0, 100);
  };
  const near = crack(18), farther = crack(100), far = crack(300);
  assert.ok(near > farther + 2 && farther > far + 2, `${near}, ${farther}, ${far} dB`);
});
