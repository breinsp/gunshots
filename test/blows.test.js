import test from "node:test";
import assert from "node:assert/strict";
import {BLOWS, blow} from "../docs/engine/blows.js";
import {burns} from "../docs/engine/fire.js";

const RATE = 44100;
const within = (sound, from, until) => 10 * Math.log10(sound.slice(from * RATE, until * RATE).reduce((sum, one) => sum + one * one, 1e-9) / ((until - from) * RATE));

test("a blow is there at once, and then it is over", () => {
  for (const of of Object.keys(BLOWS)) {
    const sound = blow(of), {seconds} = BLOWS[of];
    assert.ok(sound.every(Number.isFinite), of);
    assert.ok(within(sound, 0, 0.05) > within(sound, seconds - 0.1, seconds) + 20, `${of} rings on`);
    assert.notDeepEqual(sound.slice(0, 2000), blow(of, {seed: 2}).slice(0, 2000), `${of}: each is another one`);
  }
});

test("a fire goes round without a seam, and does not crackle", () => {
  const sound = burns(), square = sound.reduce((sum, one) => sum + one ** 2, 0) / sound.length;
  assert.ok(Math.abs(sound[0] - sound.at(-1)) < 0.1);
  assert.ok(sound.reduce((sum, one) => sum + one ** 4, 0) / sound.length / square ** 2 < 4);
});
