import test from "node:test";
import assert from "node:assert/strict";
import {CLOSE, blast} from "../docs/engine/blast.js";

const RATE = 44100;
const within = (sound, from, until) => 10 * Math.log10(sound.slice(from * RATE, until * RATE).reduce((sum, one) => sum + one * one, 1e-9) / ((until - from) * RATE));

/** Its course: how loud it is at each moment, next to its loudest (dB). */
function course(sound) {
  const all = [0, 0.02, 0.05, 0.1, 0.16, 0.25, 0.4, 0.6, 1].map((at, i, every) => Math.max(within(sound, at, every[i + 1] ?? 1.7), -60)), most = Math.max(...all);
  return all.map(one => one - most);
}
const apart = (one, other) => Math.sqrt(one.reduce((sum, level, i) => sum + (level - other[i]) ** 2, 0) / one.length);

test("each kind has a course of its own, much further from the others than one take is from the next", () => {
  const courses = Object.keys(CLOSE).map(of => [of, ...[1, 2].map(seed => course(blast(of, {seed, seconds: 2})))]);
  for (const [of, one, again] of courses) {
    for (const [other, its] of courses) if (other !== of) assert.ok(apart(one, its) > 1.2 * apart(one, again), `${of} and ${other}: ${apart(one, its)} dB, its own takes ${apart(one, again)}`);
  }
});

test("a hand grenade is dry, a rocket hits twice and a bomb rolls on", () => {
  const grenade = blast("Hand grenade"), rocket = blast("Rocket"), bomb = blast("Bomb");
  assert.ok(within(grenade, 0.2, 0.3) < within(grenade, 0, 0.02) - 18);
  assert.ok(within(rocket, 0.11, 0.14) > within(rocket, 0.05, 0.08) + 8);
  assert.ok(within(bomb, 1.5, 2) > within(bomb, 0, 0.3) - 14);
});

test("after the blow nothing bright is left, only a low rumble", () => {
  for (const of of Object.keys(CLOSE)) {
    const sound = blast(of), rises = sound.map((one, i) => one - (sound[i - 1] ?? 0)), after = (CLOSE[of].blows ?? 0.3) + 0.05;
    assert.ok(within(rises, after, after + 0.3) < within(sound, 0, after) - 28, of);
  }
});
