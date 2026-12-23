#!/usr/bin/env node
// Writes the sounds to WAV files, without a browser. `node cli.js --help` says how.

import {writeFileSync} from "node:fs";
import {parseArgs} from "node:util";
import {fileName, make, wav} from "./docs/engine/make.js";
import {KINDS, PLACES, PRESETS, changedFrom, controls, heldTo, readFrom, written} from "./docs/engine/settings.js";

const PAGE = "https://breinsp.github.io/gunshots/";

function help() {
  const lines = [
    "node cli.js [--from PRESET] [--place PLACE] [--SETTING VALUE ...] [--take N] [--takes N] [--out FILE.wav]",
    "node cli.js --link \"" + PAGE + "#...\"      what a link from the page opens",
    "node cli.js --list                          all presets and places",
    "",
    "node cli.js --from \"Pistol, 9 mm\" --barrel 200 --distance 40",
    "node cli.js --from \"Hand grenade\" --place Forest --takes 5 --out grenade.wav",
    "",
    "Settings below zero need an equals sign: --tone=-2",
  ];
  for (const [kind, {name}] of Object.entries(KINDS)) {
    lines.push("", `${name}:  --kind ${kind}`);
    for (const {type, key, label, low, high, unit, options, hint} of controls(kind)) {
      const range = type === "slide" ? `${low} to ${high} ${unit}` : type === "choose" ? Object.keys(options).join(", ") : "";
      lines.push(`  --${key.padEnd(10)} ${label.padEnd(22)} ${range.padEnd(38)} ${hint}`.trimEnd());
    }
  }
  return lines.join("\n");
}

const list = () => [
  ...Object.entries(PRESETS).flatMap(([kind, presets]) => [`${KINDS[kind].name}:`, ...Object.keys(presets).map(name => "  " + name), ""]),
  "Places:", ...Object.keys(PLACES).map(name => "  " + name),
].join("\n");

const named = (names, wanted, what) => names.find(name => name.toLowerCase() === wanted.toLowerCase())
  ?? (() => { throw new Error(`There is no ${what} "${wanted}". node cli.js --list shows them.`); })();

function wantedBy(asked) {
  if (asked.link) return readFrom(asked.link);
  const all = Object.entries(PRESETS).flatMap(([kind, presets]) => Object.keys(presets).map(from => ({kind, from})));
  if (asked.kind && !(asked.kind in KINDS)) throw new Error(`--kind is one of ${Object.keys(KINDS).join(", ")}.`);
  const kind = asked.kind ?? (asked.from ? all.find(({from}) => from === named(all.map(({from}) => from), asked.from, "preset")).kind : "gun");
  const from = asked.from && named(Object.keys(PRESETS[kind]), asked.from, `${kind} preset`);

  const known = new Map(controls(kind).map(control => [control.key, control])), set = {};
  for (const [key, value] of Object.entries(asked)) {
    if (["kind", "from", "place", "take", "takes", "out"].includes(key)) continue;
    const control = known.get(key);
    if (!control) throw new Error(`--${key} means nothing for: ${KINDS[kind].name.toLowerCase()}.`);
    if (control.type === "slide" && (value === "" || !(Number(value) >= control.low && Number(value) <= control.high)))
      throw new Error(`--${key} goes from ${control.low} to ${control.high} ${control.unit}`.trimEnd() + ".");
    if (control.type === "choose" && !Object.hasOwn(control.options, value)) throw new Error(`--${key} is one of ${Object.keys(control.options).join(", ")}.`);
    set[key] = value;
  }
  if (kind === "gun" && ("distance" in set || "angle" in set)) set.listener ??= "other"; // one's own is never far away
  const place = asked.place && PLACES[named(Object.keys(PLACES), asked.place, "place")];
  return heldTo({kind, from, take: asked.take, ...place, ...set});
}

function main() {
  const keys = new Map(Object.keys(KINDS).flatMap(controls).map(({key, type}) => [key, {type: type === "switch" ? "boolean" : "string"}]));
  const text = Object.fromEntries(["kind", "from", "place", "take", "takes", "out", "link"].map(key => [key, {type: "string"}]));
  const {values: asked} = parseArgs({options: {...Object.fromEntries(keys), ...text, list: {type: "boolean"}, help: {type: "boolean", short: "h"}}});
  if (asked.help) return console.log(help());
  if (asked.list) return console.log(list());

  const want = wantedBy(asked), takes = Math.max(Math.trunc(Number(asked.takes ?? 1)) || 1, 1);
  const out = (asked.out ?? fileName({...want, take: 1}, changedFrom(want).length > 0)).replace(/(\.wav)?$/i, "");
  for (let n = 0; n < takes; n++) {
    const {sides, facts} = make({...want, take: want.take + n}), file = `${out}${takes > 1 ? "-" + (want.take + n) : ""}.wav`;
    writeFileSync(file, wav(sides));
    console.log(file);
    if (n === 0) for (const [name, amount, unit] of facts) console.log(`  ${name}: ${amount} ${unit}`.trimEnd());
  }
  console.log(`  ${PAGE}#${written(want)}`);
}

try {
  main();
} catch (wrong) {
  console.error(wrong.message);
  process.exitCode = 1;
}
