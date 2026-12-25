import test from "node:test";
import assert from "node:assert/strict";
import {forward, roomFor} from "../docs/engine/fft.js";
import {Gun, RATE} from "../docs/engine/sound.js";
import {make} from "../docs/engine/make.js";
import {PLACES, PRESETS, heldTo} from "../docs/engine/settings.js";

const CANNONS = ["Autocannon, 25 mm", "Autocannon, 30 mm", "Tank gun, 120 mm", "Howitzer, 155 mm"];
const fired = (from, more = {}) => make(heldTo({kind: "gun", from, listener: "other", distance: 40, ...PLACES.Valley, ...more})).sides[0];

/** dB: how loud the pitches from `low` to `high` Hz are between two moments (ms). */
function loudness(side, from, to, low = 20, high = 20000) {
  const piece = Float64Array.from(side.subarray(from * RATE / 1000, to * RATE / 1000)), size = roomFor(4 * piece.length);
  const {re, im} = forward(piece, size);
  let sum = 0;
  for (let k = Math.ceil(low * size / RATE); k < high * size / RATE; k++) sum += re[k] ** 2 + im[k] ** 2;
  return 10 * Math.log10(2 * sum / size / piece.length + 1e-12);
}
const tank = fired("Tank gun, 120 mm"), rifle = fired("Heavy rifle, .50, with a brake");

test("what one can carry is no cannon, a tank's gun wholly one", () => {
  const vast = from => new Gun(PRESETS.gun[from]).vast;
  for (const from of Object.keys(PRESETS.gun)) if (!CANNONS.includes(from)) assert.equal(vast(from), 0, from);
  assert.ok(vast(CANNONS[0]) > 0 && vast(CANNONS[0]) < vast(CANNONS[1]) && vast(CANNONS[1]) < 0.5 && vast(CANNONS[2]) > 0.9);
});

test("a tank's gun booms deeper and longer than a heavy rifle and rolls on after it", () => {
  assert.ok(loudness(tank, 60, 250, 20, 120) > loudness(rifle, 60, 250, 20, 120) + 3);
  assert.ok(loudness(tank, 2500, 4000) > loudness(rifle, 2500, 4000) + 4);
});

test("it cracks, and falls away behind that", () => {
  assert.ok(loudness(tank, 0, 20, 2000, 12000) > loudness(tank, 60, 150, 2000, 12000) + 12, "it only roars");
  assert.ok(loudness(tank, 0, 100) > loudness(tank, 400, 1000) + 10, "it is as loud all the way"); // the 88 mm gun: some 14
});

test("a small loudspeaker plays its boom, too", () => {
  assert.ok(loudness(tank, 20, 250, 90, 360) > loudness(tank, 20, 250, 20, 90) - 9);
});

test("from inside there is no crack", () => {
  const inside = fired("Tank gun, 120 mm", {listener: "inside"});
  assert.ok(loudness(inside, 0, 60, 2000, 12000) < loudness(tank, 0, 60, 2000, 12000) - 5);
});

/** dB: how far the strongest pitch from `low` to `high` Hz stands out of its neighbours, `from` to `to` ms in. Noise: up to 20, struck steel: 28 and more. */
function rings(side, from, to, low, high) {
  const piece = Float64Array.from(side.subarray(from * RATE / 1000, to * RATE / 1000)), size = roomFor(2 * piece.length);
  const {re, im} = forward(piece.map((one, i) => one * Math.sin(Math.PI * i / piece.length) ** 2), size);
  const loud = k => 10 * Math.log10(re[k] ** 2 + im[k] ** 2 + 1e-20);
  let most = 0;
  for (let k = Math.ceil(low * size / RATE); k < high * size / RATE; k++) {
    const around = Array.from({length: Math.ceil(k / 2)}, (_, i) => loud(Math.floor(k * 0.8) + i)).sort((a, b) => a - b);
    most = Math.max(most, loud(k) - around[around.length >> 1]);
  }
  return most;
}

test("no steel clings behind it, from inside or out", () => {
  for (const from of CANNONS)
    for (const where of [{listener: "inside"}, {distance: 40}])
      for (const start of [100, 500, 850]) {
        const out = rings(fired(from, where), start, start + 180, 400, 6000);
        assert.ok(out < 22, `${from} ${JSON.stringify(where)}: ${out.toFixed(1)} dB at ${start} ms`);
      }
});

test("cannons are finite wherever one hears them", () => {
  for (const from of CANNONS)
    for (const where of [{listener: "own"}, {listener: "inside"}, {distance: 3}, {distance: 5000}])
      assert.ok(fired(from, {seconds: 1, ...where}).every(Number.isFinite), from);
});
