import test from "node:test";
import assert from "node:assert/strict";
import {backward, forward, roomFor, spread} from "../docs/engine/fft.js";
import {Chance} from "../docs/engine/chance.js";

const near = (a, b, off = 1e-9) => assert.ok(Math.abs(a - b) < off, `${a} is not ${b}`);

test("a size holds what it is for, and little more", () => {
  for (const count of [1, 3, 4, 5, 12, 13, 1000, 40000, 300000]) {
    const size = roomFor(count);
    assert.ok(size >= count && (count < 12 || size < 1.51 * count), `${count} in ${size}`);
    assert.ok(Number.isInteger(size / 4));
  }
});

for (const size of [4, 8, 12, 16, 24, 48, 64, 96, 192]) {
  test(`${size} samples come apart as the definition says, and together again`, () => {
    const samples = new Chance(size).normal(size), {re, im} = forward(samples, size);
    for (let k = 0; k <= size / 2; k++) {
      let r = 0, i = 0;
      for (let n = 0; n < size; n++) {
        r += samples[n] * Math.cos(2 * Math.PI * k * n / size);
        i -= samples[n] * Math.sin(2 * Math.PI * k * n / size);
      }
      near(re[k], r);
      near(im[k], i);
    }
    backward({re, im, size}).forEach((one, n) => near(one, samples[n]));
  });
}

test("long ones survive the way there and back", () => {
  for (const size of [98304, 131072, 196608]) {
    const samples = new Chance(size).normal(size), back = backward(forward(samples, size));
    let worst = 0;
    for (let n = 0; n < size; n++) worst = Math.max(worst, Math.abs(back[n] - samples[n]));
    assert.ok(worst < 1e-11, `${worst}`);
  }
});

test("a sound is heard once for every entry, that much later and that loud", () => {
  assert.deepEqual([...spread(Float64Array.of(1, 2), Float64Array.of(1, 0, 0, -1))].map(one => Math.round(one * 1e9) / 1e9 + 0), [1, 2, 0, -1, -2]);
});
