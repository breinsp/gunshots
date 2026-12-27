import test from "node:test";
import assert from "node:assert/strict";
import {forward, roomFor} from "../docs/engine/fft.js";
import {RATE} from "../docs/engine/sound.js";
import {make} from "../docs/engine/make.js";
import {heldTo} from "../docs/engine/settings.js";

// What was fitted to recordings, held on to: and that the settings still mean something.
const RIFLE = "Assault rifle, 7.62×39", fired = (from, more = {}) => make(heldTo({kind: "gun", from, seconds: 0.8, ...more})).sides[0];

/** dB: how loud the pitches from `low` to `high` Hz are between two moments (ms). */
function loudness(side, from, to, low = 20, high = 20000) {
  const piece = Float64Array.from(side.subarray(from * RATE / 1000, to * RATE / 1000)), size = roomFor(4 * piece.length);
  const {re, im} = forward(piece, size);
  let sum = 0;
  for (let k = Math.ceil(low * size / RATE); k < high * size / RATE; k++) sum += re[k] ** 2 + im[k] ** 2;
  return 10 * Math.log10(2 * sum / size / piece.length + 1e-12);
}
const about = (value, wanted, off, what) => assert.ok(Math.abs(value - wanted) <= off, `${what}: ${value.toFixed(1)} dB, not ${wanted}`);
const rifle = fired(RIFLE), pistol = fired("Pistol, 9 mm");

test("a rifle crackles, then hits, then booms for a tenth of a second and is gone", () => {
  about(loudness(rifle, 0, 5), -13, 5, "crackle");
  about(loudness(rifle, 15, 60), -3, 2, "blast");
  assert.ok(loudness(rifle, 20, 70, 30, 120) > loudness(rifle, 130, 260, 30, 120) + 12, "its boom goes on and on");
});

test("a pistol is over sooner than a rifle and hardly booms", () => {
  assert.ok(loudness(pistol, 90, 180) < loudness(rifle, 90, 180) - 6);
  assert.ok(loudness(pistol, 30, 90, 30, 120) < loudness(rifle, 30, 90, 30, 120) - 12);
});

test("what comes back gets darker and darker", () => {
  const bright = (from, to) => loudness(rifle, from, to, 4000, 12000) - loudness(rifle, from, to, 400, 1500);
  assert.ok(bright(20, 60) > bright(180, 300) + 3 && bright(180, 300) > bright(500, 750) + 3);
});

test("a short barrel leaves more to roll on, a silencer less", () => {
  const rolls = more => loudness(fired(RIFLE, more), 100, 400, 30, 1500);
  assert.ok(rolls({barrel: 150}) > rolls({barrel: 700}) + 1);
  assert.ok(rolls({silencer: 30}) < rolls({}) - 4);
});

test("the further away, the darker, and the more of it is echo", () => {
  const sounds = [18, 100, 400, 1000].map(distance => fired(RIFLE, {listener: "other", distance}));
  const bright = sounds.map(sound => loudness(sound, 0, 500, 4000, 12000) - loudness(sound, 0, 500, 200, 1000));
  for (let i = 1; i < bright.length; i++) assert.ok(bright[i] < bright[i - 1] - 1, bright.map(one => one.toFixed(1)).join(", "));
});

test("a silencer takes the boom, but not the crack of a bullet faster than sound", () => {
  const silenced = {silencer: 30}, beside = {listener: "other", distance: 18}, carbine = "Carbine, 5.56×45", slow = "Pistol, .45";
  const boom = side => loudness(side, 0, 100, 30, 120) - loudness(side, 0, 100, 200, 10000);
  assert.ok(boom(fired(carbine, silenced)) < boom(fired(carbine)) - 3, "it booms on");
  const torn = side => loudness(side, 40, 100, 1500, 7000) - loudness(side, 0, 40, 200, 10000);
  assert.ok(torn(fired(carbine, {...silenced, ...beside})) > torn(fired(slow, {...silenced, ...beside})) + 10, "nothing is torn open");
});

test("a silenced shot is over soon", () => {
  const fades = side => loudness(side, 110, 210) - loudness(side, 5, 20);
  for (const from of ["Carbine, 5.56×45", "Submachine gun, 9 mm"]) assert.ok(fades(fired(from, {silencer: 30})) < fades(fired(from)) - 5, from);
});
