import test from "node:test";
import assert from "node:assert/strict";
import {CLOSE, blast} from "../docs/engine/blast.js";

const RATE = 44100;
const within = (sound, from, until) => 10 * Math.log10(sound.slice(from * RATE, until * RATE).reduce((sum, one) => sum + one * one, 1e-9) / ((until - from) * RATE));

test("no take is another one's, a bomb rolls on, and a shell is a shorter one of its kind", () => {
  for (const of of Object.keys(CLOSE)) {
    const [one, other] = [1, 2].map(seed => blast(of, {seed, seconds: 2}));
    assert.ok(one.every(Number.isFinite) && one.some((sample, i) => Math.abs(sample - other[i]) > 0.05), of);
  }
  const fades = of => within(blast(of), 0, 0.3) - within(blast(of), 1, 1.5);
  assert.ok(fades("Bomb") < 14);
  assert.ok(fades("Artillery shell") > fades("Bomb") + 4);
  assert.ok(fades("Hand grenade") > fades("Artillery shell") + 4);
});

test("after the blow nothing bright is left, only a low rumble", () => {
  for (const of of Object.keys(CLOSE)) {
    const sound = blast(of), rises = sound.map((one, i) => one - (sound[i - 1] ?? 0)), after = (CLOSE[of].blows ?? 0.3) + 0.05;
    assert.ok(within(rises, after, after + 0.3) < within(sound, 0, after) - 28, of);
  }
});

test("Farther off a shell stays the same one, with less of a crack", () => {
  const near = blast("Tank shell", {seed: 1, seconds: 4}), far = blast("Tank shell", {seed: 1, seconds: 4, distance: 300});
  const loud = sound => Math.sqrt(sound.subarray(0, 44100).reduce((sum, one) => sum + one * one, 0) / 44100);
  const edge = sound => Math.sqrt(sound.subarray(1, 1323).reduce((sum, one, i) => sum + (one - sound[i]) ** 2, 0) / 1323);
  assert.ok(Math.abs(20 * Math.log10(loud(near) / loud(far))) < 2);
  assert.ok(edge(far) < 0.8 * edge(near));
});
