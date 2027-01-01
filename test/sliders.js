import test from "node:test";
import assert from "node:assert/strict";
import {controls, heldTo} from "../docs/engine/settings.js";
import {pieces, workOut} from "../docs/engine/make.js";

const worked = want => workOut(want, pieces(want)[0]);

/** Each of them changes the sound, and none of them breaks it at either end. `part` of `parts`, to do them side by side. */
export function everySlider(kind, part = 0, parts = 1) {
  for (const {type, key, label, low, high, options, when} of controls(kind).filter((_, i) => i % parts === part)) {
    test(`${kind}: ${label}`, () => {
      const base = {kind, ...(key === "seconds" ? {} : {seconds: ["collapse", "distant", "blast"].includes(kind) ? 3 : 0.8})};
      for (const [other, fits] of Object.entries(when ?? {})) base[other] = fits[0];
      const usual = heldTo(base), before = worked(usual);
      for (const value of type === "slide" ? [low, high] : type === "choose" ? Object.keys(options) : [true, false]) {
        const want = heldTo({...base, [key]: value});
        if (want[key] === usual[key]) continue;
        const sound = worked(want);
        assert.ok(sound.every(Number.isFinite), `${key} ${value} breaks it`);
        assert.ok(sound.some(one => one !== 0), `${key} ${value} silences it`);
        assert.ok(sound.length !== before.length || sound.some((one, i) => Math.abs(one - before[i]) > 1e-4), `${key} ${value} changes nothing`);
      }
    });
  }
}
