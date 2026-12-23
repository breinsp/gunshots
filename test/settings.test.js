import test from "node:test";
import assert from "node:assert/strict";
import {KINDS, PLACES, PRESETS, LAND, changedFrom, controls, heldTo, readFrom, surprise, untouched, written} from "../docs/engine/settings.js";
import {fileName} from "../docs/engine/make.js";

const everyPreset = Object.entries(PRESETS).flatMap(([kind, presets]) => Object.keys(presets).map(from => ({kind, from})));

test("every preset is within what the sliders can do", () => {
  for (const {kind, from} of everyPreset) {
    const keys = controls(kind).map(control => control.key);
    for (const key of Object.keys(PRESETS[kind][from])) assert.ok(keys.includes(key), `${from}: ${key}`);
    assert.deepEqual(heldTo({kind, from}), untouched(kind, from));
  }
});

test("every place sets all there is to a place", () => {
  for (const land of Object.values(PLACES)) assert.deepEqual(Object.keys(land), LAND);
});

test("a link opens exactly what it was made from", () => {
  for (const preset of everyPreset) {
    assert.deepEqual(readFrom("#" + written(heldTo(preset))), heldTo(preset));
    for (let i = 0; i < 50; i++) {
      const want = surprise(heldTo(preset));
      assert.deepEqual(readFrom("https://somewhere/#" + written(want)), want);
      assert.deepEqual(heldTo(want), want);
    }
  }
});

test("a link names only what was changed", () => {
  assert.equal(written(heldTo({kind: "gun", from: "Pistol, 9 mm", barrel: 200})), "kind=gun&from=Pistol%2C+9+mm&barrel=200");
});

test("what makes no sense is left as it was, what goes too far is held back", () => {
  const plain = untouched("gun", Object.keys(PRESETS.gun)[0]);
  assert.deepEqual(readFrom(""), plain);
  assert.deepEqual(readFrom("#kind=__proto__&from=toString&action=constructor&barrel=long&bore=&take=x&nothing=1"), plain);
  const want = readFrom("#barrel=1e9&bullet=-5&brake=true&take=-3");
  assert.deepEqual([want.barrel, want.bullet, want.brake, want.take], [1200, 1, true, 1]);
});

test("powder always fits in", () => {
  const want = heldTo({kind: "gun", powder: 10, case: 1});
  assert.equal(want.case, 10.5);
  assert.deepEqual(changedFrom(want), ["powder", "case"]);
});

test("files get names that work everywhere", () => {
  for (const preset of everyPreset) assert.match(fileName({...preset, take: 12}, true), /^[a-z0-9][a-z0-9.-]*-changed-12\.wav$/);
});

test("nothing is named twice", () => {
  for (const kind of Object.keys(KINDS)) {
    const keys = controls(kind).map(control => control.key);
    assert.equal(new Set(keys).size, keys.length);
  }
});
