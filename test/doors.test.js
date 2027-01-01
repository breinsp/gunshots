import test from "node:test";
import assert from "node:assert/strict";
import {HINGED, hinged} from "../docs/engine/doors.js";
import {SLOW, slowly} from "../docs/engine/slow.js";

const RATE = 44100;
const loudestAt = sound => sound.reduce((best, one, i) => Math.abs(one) > Math.abs(sound[best]) ? i : best, 0) / RATE;

test("whatever closes slams at the end of its way, and no take is another one's", () => {
  for (const of of Object.keys(HINGED)) {
    const [one, other] = [1, 2].map(seed => hinged(of, {seed}));
    assert.ok(one.every(Number.isFinite), of);
    assert.ok(one.some((sample, i) => Math.abs(sample - other[i]) > 0.02), of);
    if (of.endsWith("closes")) assert.ok(loudestAt(one) > 0.3, of);
  }
});

test("a slow bullet is loudest as it goes past", () => {
  for (const of of Object.keys(SLOW)) assert.ok(Math.abs(loudestAt(slowly(of)) - 0.13) < 0.035, of);
});
