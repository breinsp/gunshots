import test from "node:test";
import assert from "node:assert/strict";
import {Charge, Gun, decibels} from "../docs/engine/sound.js";
import {make, wav, workOut} from "../docs/engine/make.js";
import {heldTo} from "../docs/engine/settings.js";

const about = (value, wanted, share) => assert.ok(Math.abs(value / wanted - 1) < share, `${value}, not about ${wanted}`);

test("bullets leave about as fast as real ones do", () => {
  about(new Gun({bore: 7.62, bullet: 7.9, powder: 1.65, case: 2.1, barrel: 415}).velocity, 715, 0.06); // 7.62×39
  about(new Gun({bore: 5.56, bullet: 4, powder: 1.7, case: 1.8, barrel: 508}).velocity, 948, 0.06); // 5.56×45
  about(new Gun({bore: 9, bullet: 8, powder: 0.42, case: 0.8, barrel: 120}).velocity, 370, 0.06); // 9×19
  about(new Gun({bore: 12.7, bullet: 42, powder: 15, case: 17.5, barrel: 737}).velocity, 850, 0.06); // .50
  about(new Gun({bore: 25, bullet: 185, powder: 92, case: 115, barrel: 2000}).velocity, 1100, 0.06); // 25×137
});

test("a longer barrel makes the bullet faster and the blast smaller", () => {
  const short = new Gun({bore: 5.56, bullet: 4, powder: 1.7, case: 1.8, barrel: 200}), long = new Gun({...short, barrel: 500});
  assert.ok(long.velocity > short.velocity);
  assert.ok(long.blast(1, 90).peak < short.blast(1, 90).peak);
});

test("a carbine is about 160 dB at its firer's ear, and a brake adds to that", () => {
  const carbine = {bore: 5.56, bullet: 4, powder: 1.7, case: 1.8, barrel: 370}, at = gun => decibels(gun.blast(0.79, 165).peak);
  about(at(new Gun(carbine)), 160, 0.015);
  assert.ok(at(new Gun({...carbine, brake: true})) > at(new Gun(carbine)) + 5);
  assert.ok(at(new Gun({...carbine, silencer: 30})) < at(new Gun(carbine)) - 20);
});

test("a kilogram of explosive does at 10 m what Kinney and Graham's tables say", () => {
  about(new Charge({tnt: 1}).blast(10).peak, 11000, 0.15); // Pa
});

test("the same input gives the same sound, another take another one", () => {
  const want = heldTo({kind: "gun", from: "Pistol, 9 mm", seconds: 0.6}), one = make(want), same = make(want), other = make({...want, take: 2});
  assert.deepEqual(one.sides, same.sides);
  assert.notDeepEqual(one.sides[0], other.sides[0]);
  assert.notDeepEqual(one.sides[0], one.sides[1]); // nor do two ears hear the same
});

test("a finished sound is as loud as a file can hold, and fades out", () => {
  for (const kind of ["gun", "explosion", "bullet"]) {
    const {sides, picture} = make(heldTo({kind})), peak = Math.max(...sides.map(side => side.reduce((most, one) => Math.max(most, Math.abs(one)), 0)));
    about(peak, 1, 1e-6);
    for (const side of sides) assert.ok(Math.abs(side.at(-1)) < 1e-6);
    assert.equal(Math.max(...picture.cells), 255);
  }
});

test("with everything turned off there is nothing to hear, and it says so", () => {
  const gun = {kind: "gun", close: 0, rough: 0, hills: 0, walls: 0, seconds: 0.6};
  for (const part of ["wave", "roar", "fire", "ring", "crack", "thud", "works"]) gun[part] = 0;
  assert.throws(() => make(heldTo(gun)), /nothing left/);
  assert.ok(make(heldTo({...gun, thud: 1})).sides[0].every(Number.isFinite)); // the kick alone
});

test("the file says what is in it", () => {
  const file = wav([Float32Array.of(1, -1, 0.5), Float32Array.of(0, 0, 0)], 1), view = new DataView(file.buffer);
  assert.equal(file.length, 44 + (441 + 3) * 4);
  assert.equal(new TextDecoder("latin1").decode(file.subarray(0, 4)), "RIFF");
  assert.equal(view.getUint32(4, true), file.length - 8);
  assert.equal(view.getUint32(40, true), file.length - 44);
  assert.deepEqual([0, 1, 2].map(i => view.getInt16(44 + (441 + i) * 4, true)), [32767, -32767, 16384]);
});

test("one ear is worked out like the other, and alone", () => {
  const want = heldTo({kind: "gun", seconds: 0.6});
  assert.equal(workOut(want, 1).length, workOut(want, 2).length);
});
