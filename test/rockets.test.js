import test from "node:test";
import assert from "node:assert/strict";
import {CARRIED, ROCKETS, WHISTLES, carried, launch, whistle} from "../docs/engine/rockets.js";

const RATE = 44100;
const within = (sound, from, until) => 10 * Math.log10(sound.slice(from * RATE, until * RATE).reduce((sum, one) => sum + one * one, 1e-9) / ((until - from) * RATE));

/** 3 for even noise. Far more where single waves stand out, which is a crackle. */
function spikes(sound) {
  const rises = sound.map((one, i) => one - (sound[i - 1] ?? 0)), square = rises.reduce((sum, one) => sum + one ** 2, 0) / rises.length;
  return rises.reduce((sum, one) => sum + one ** 4, 0) / rises.length / square ** 2;
}

test("a motor is there at once, roars evenly and is far away after two seconds", () => {
  for (const of of Object.keys(ROCKETS)) {
    for (const [side] of [launch(of), launch(of, {listener: "own"})]) {
      const lit = ROCKETS[of].lights;
      assert.ok(side.every(Number.isFinite), of);
      assert.ok(within(side, lit + 0.1, lit + 0.3) > within(side, 1.8, 2.1) + 5, `${of} leaves`);
      assert.ok(spikes(side.slice((lit + 0.2) * RATE, (lit + 0.4) * RATE)) < 7, `${of} crackles`);
    }
  }
});

test("from far away it is dull, and on the shoulder each ear has its own", () => {
  const rough = sound => within(sound.map((one, i) => one - (sound[i - 1] ?? 0)), 0.2, 0.6) - within(sound, 0.2, 0.6);
  const [near] = launch("Rocket, from the shoulder"), [far] = launch("Rocket, from the shoulder", {listener: "far"}), [left, right] = launch("Rocket, from the shoulder", {listener: "own"});
  assert.ok(rough(far) < rough(near) - 6);
  assert.ok(left.some((one, i) => Math.abs(one - right[i]) > 0.05));
});

test("what is carried along begins as it ends, and a whistle is loudest where it hits", () => {
  for (const of of Object.keys(CARRIED)) {
    const sound = carried(of), steps = sound.map((one, i) => Math.abs(one - sound.at(i - 1)));
    assert.ok(steps[0] < 1.2 * steps.reduce((most, one, i) => i ? Math.max(most, one) : most, 0), of);
  }
  for (const of of Object.keys(WHISTLES)) {
    const sound = whistle(of);
    assert.ok(within(sound, 0.7, 0.8) > within(sound, 0.1, 0.2) + 10, of);
  }
});
