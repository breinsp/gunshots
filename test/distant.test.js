import test from "node:test";
import assert from "node:assert/strict";
import {MADE_OF, STRUCK, distant} from "../docs/engine/distant.js";
import {forward, roomFor} from "../docs/engine/fft.js";

const RATE = 44100;

/** Share of its energy between two pitches. */
function share(sound, low, high) {
  const size = roomFor(sound.length), {re, im} = forward(sound, size);
  let within = 0, all = 0;
  for (let k = 1; k <= size / 2; k++) {
    const power = re[k] ** 2 + im[k] ** 2, pitch = k * RATE / size;
    all += power;
    if (pitch >= low && pitch < high) within += power;
  }
  return within / all;
}

/** s until 95 % of it have been heard. */
function lasts(sound) {
  const all = sound.reduce((sum, one) => sum + one ** 2, 0);
  let heard = 0;
  return sound.findIndex(one => (heard += one ** 2) > 0.95 * all) / RATE;
}

test("every kind can be heard, and no take is another one's", () => {
  for (const of of Object.keys(MADE_OF)) {
    const [one, other] = [1, 2].map(seed => distant(of, {seed, seconds: 1}));
    assert.ok(one.every(Number.isFinite) && one.some(sample => Math.abs(sample) > 0.3), of);
    assert.ok(one.some((sample, i) => Math.abs(sample - other[i]) > 0.05), of);
  }
});

test("a bomb rolls on, and a missile high up is a bright crack that is over at once", () => {
  const bomb = distant("Bomb"), missile = distant("Missile, high up");
  assert.ok(lasts(bomb) > 1.2, `${lasts(bomb)} s`);
  assert.ok(lasts(missile) < 0.25, `${lasts(missile)} s`);
  assert.ok(share(missile, 1000, 20000) > 10 * share(bomb, 1000, 20000));
});

test("a larger one is deeper, and one from further off duller", () => {
  assert.ok(share(distant("Tank shell", {size: 2.5}), 0, 120) > share(distant("Tank shell", {size: 0.5}), 0, 120));
  assert.ok(share(distant("Rocket", {distance: 5000}), 2000, 20000) < share(distant("Rocket", {distance: 500}), 2000, 20000));
});

test("a shell that strikes is over at once, and nothing it strikes rings", () => {
  for (const of of Object.keys(STRUCK)) {
    const sound = distant(of), size = roomFor(8192);
    assert.ok(lasts(sound) < (of.endsWith("far away") ? 0.8 : 0.45), `${of}: ${lasts(sound)} s`);
    // A note is a line far above what is around it, a tenth of a second on.
    const {re, im} = forward(sound.slice(4410, 4410 + 8192), size), loud = [];
    for (let k = 1; k < size / 2; k++) loud.push(re[k] ** 2 + im[k] ** 2);
    for (let k = 60; k < 900; k++) {
      const around = loud.slice(k - 30, k + 30).sort((a, b) => a - b)[30];
      assert.ok(loud[k] < 200 * around + 1e-6, `${of} rings at ${(k * RATE / size).toFixed(0)} Hz`);
    }
  }
});
