import test from "node:test";
import assert from "node:assert/strict";
import {FALLS, collapse} from "../docs/engine/collapse.js";

const RATE = 44100;
const loud = (sound, from, until) => Math.sqrt(sound.slice(from * RATE, until * RATE).reduce((sum, one) => sum + one * one, 0) / (until - from) / RATE);

test("a building cracks, lands and crumbles, and no take is another one's", () => {
  for (const of of Object.keys(FALLS)) {
    const [one, other] = [1, 2].map(seed => collapse(of, {seed})), lands = FALLS[of].find(row => row.part === "lands").from, ends = one.length / RATE;
    assert.ok(one.every(Number.isFinite), of);
    assert.ok(loud(one, 0, 0.3) > 0.01, `${of} begins at once`);
    assert.ok(loud(one, lands, lands + 0.5) > 3 * loud(one, 0, 0.3), `${of} lands`);
    assert.ok(loud(one, ends - 1, ends - 0.2) < loud(one, lands, lands + 0.5) / 4, `${of} dies away`);
    assert.ok(one.some((sample, i) => Math.abs(sample - other[i]) > 0.05), of);
  }
});
