import test from "node:test";
import assert from "node:assert/strict";
import {FALLS, collapse} from "../docs/engine/collapse.js";

const RATE = 44100;
const loud = (sound, from, until) => Math.sqrt(sound.slice(from * RATE, until * RATE).reduce((sum, one) => sum + one * one, 0) / (until - from) / RATE);

test("a building cracks, lands and crumbles, and no take is another one's", () => {
  for (const of of Object.keys(FALLS)) {
    const [one, other] = [1, 2].map(seed => collapse(of, {seed})), lands = FALLS[of].find(row => row.part === "lands")?.from, ends = one.length / RATE;
    assert.ok(one.every(Number.isFinite), of);
    const last = Math.min(ends / 5, 1);
    assert.ok(loud(one, 0, 0.3) > 0.01, `${of} begins at once`);
    if (lands) assert.ok(loud(one, lands, lands + 0.3) > loud(one, 0, lands), `${of} lands`);
    assert.ok(loud(one, ends - last, ends - 0.1) < loud(one, lands ?? 0, (lands ?? 0) + 0.3) / 4, `${of} dies away`);
    assert.ok(one.some((sample, i) => Math.abs(sample - other[i]) > 0.05), of);
  }
});

test("a bulb pops, and nothing of it rings", () => {
  for (let seed = 1; seed <= 5; seed++) {
    const one = collapse("Lamp bulb", {seed});
    assert.ok(loud(one, 0, 0.1) > 5 * loud(one, 0.3, 0.7), "the pop is the loudest");
    // What rings is like itself a few waves later. Noise is not.
    for (let from = 0.02; from < 0.7; from += 0.01) {
      const part = one.slice(from * RATE, (from + 0.01) * RATE), sum = part.reduce((all, sample) => all + sample * sample, 0);
      if (sum < 1e-4) continue;
      for (let lag = 80; lag < 160; lag++) {
        let like = 0;
        for (let i = lag; i < part.length; i++) like += part[i] * part[i - lag];
        assert.ok(like / sum < 0.6, `at ${from.toFixed(2)} s`);
      }
    }
  }
});
