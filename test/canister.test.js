import test from "node:test";
import assert from "node:assert/strict";
import {drops, pours} from "../docs/engine/canister.js";

const RATE = 44100;
const within = (sound, from, until) => 10 * Math.log10(sound.slice(from * RATE, until * RATE).reduce((sum, one) => sum + one * one, 1e-9) / ((until - from) * RATE));

test("smoke pours out with a pop, settles and runs dry, and nothing stands out of it", () => {
  const sound = pours({seconds: 8}), rush = sound.slice(1 * RATE, 1.5 * RATE), square = rush.reduce((sum, one) => sum + one ** 2, 0) / rush.length;
  assert.ok(within(sound, 0, 0.05) > within(sound, 0.3, 0.5) + 3, "the pop");
  assert.ok(within(sound, 0.1, 0.4) > within(sound, 2, 3) + 3, "it settles");
  assert.ok(within(sound, 7.8, 8) < within(sound, 2, 3) - 10, "it runs dry");
  assert.ok(rush.reduce((sum, one) => sum + one ** 4, 0) / rush.length / square ** 2 < 4, "it crackles");
});

test("a can comes down with a short knock", () => {
  const sound = drops();
  assert.ok(within(sound, 0, 0.05) > within(sound, 0.15, 0.2) + 20);
});
