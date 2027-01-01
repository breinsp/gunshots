// From settings to a finished sound: the samples, a picture of them, some facts and a file.

import {forward, roomFor} from "./fft.js";
import {ACROSS, CAMP, Charge, Gun, PURE, RATE, SOUND, atTheCheek, decibels, explosion, fromInside, passing, shot, toPeak} from "./sound.js";
import {blast} from "./blast.js";
import {collapse} from "./collapse.js";
import {hinged} from "./doors.js";
import {distant} from "./distant.js";
import {slowly} from "./slow.js";
import {carried, launch, whistle} from "./rockets.js";
import {LAND} from "./settings.js";

const only = (settings, keys) => Object.fromEntries(keys.filter(key => key in settings).map(key => [key, settings[key]]));
const mixOf = want => ({...PURE, ...only(want, Object.keys(PURE))});
const gunOf = want => new Gun({...only(want, ["bore", "bullet", "powder", "case", "barrel", "action", "brake", "flash", "silencer", "hollow"]),
  interval: 60 / want.rpm, mix: mixOf(want)});
const chargeOf = want => new Charge({...only(want, ["tnt", "casing"]), mix: mixOf(want)});

function landOf(want) {
  const land = only(want, LAND);
  if (want.listener === "own") return land;
  // From out in the open one hears less of what is right around it.
  return {...land, close: land.close * ACROSS.close / CAMP.close, rough: land.rough * ACROSS.rough / CAMP.rough};
}

/** The pieces a sound is worked out in, which can be done side by side: an ear each. */
export const pieces = want => want.kind === "gun" && want.listener !== "other" ? [1, 2] : want.kind === "rocket" && want.listener === "own" ? [0, 1] : [0];

/** One of them. */
export function workOut(want, piece) {
  const seed = want.take, {distance, angle} = want;
  if (want.kind === "gun") {
    const gun = gunOf(want), seconds = want.seconds ? Math.max(want.seconds, 0.6) : gun.lasts, land = landOf(want);
    return piece ? (want.listener === "own" ? atTheCheek : fromInside)(piece, gun, {seconds, land, seed}) : shot(gun, distance, {seconds, land, seed, angle});
  }
  if (want.kind === "explosion") {
    const seconds = want.seconds ? Math.max(want.seconds, 0.8) : distance < 100 ? 3.4 : 4;
    return explosion(chargeOf(want), distance, {seconds, land: landOf(want), seed});
  }
  if (want.kind === "distant" || want.kind === "strike") return distant(want.of, {...want, mix: want, seed});
  if (want.kind === "blast") return blast(want.of, {...want, mix: want, seed});
  if (want.kind === "rocket") return launch(want.of, {...want, mix: want, seed})[piece];
  if (want.kind === "carried") return carried(want.of, {...want, seed});
  if (want.kind === "whistle") return whistle(want.of, {...want, mix: want, seed});
  if (want.kind === "slow") return slowly(want.of, {...want, seed});
  if (want.kind === "hinged") return hinged(want.of, {...want, mix: want, seed});
  if (want.kind === "collapse") return collapse(want.of, {...want, mix: want, seed});
  return passing(want.bore, want.slender * want.bore, want.velocity, want.miss, {seconds: want.miss < 6 ? 0.7 : 0.9, seed, mix: mixOf(want)});
}

/** All pieces put together. */
export function finished(want, worked) {
  const sides = toPeak(worked), mono = sides[0].map((one, i) => (one + sides.at(-1)[i]) / 2);
  if (!mono.every(Number.isFinite)) throw new Error("That cannot be worked out.");
  if (mono.every(one => one === 0)) throw new Error("There is nothing left to hear. Turn some of it up again.");
  return {sides: sides.map(side => Float32Array.from(side)), picture: picture(mono), facts: [...factsOf(want), ...heard(mono)]};
}

export const make = want => finished(want, pieces(want).map(piece => workOut(want, piece)));

const short = amount => amount < 10 ? String(Number(amount.toPrecision(2))) : amount.toFixed(0);

function factsOf(want) {
  if (want.kind === "gun") {
    const gun = gunOf(want), {peak} = want.listener !== "other"
      ? gun.blast(Math.max(0.42 + gun.barrel * 1e-3, 0.7), 165) : gun.blast(want.distance, want.angle);
    return [
      ["Bullet leaves at", gun.velocity.toFixed(0), "m/s"],
      ["Pressure at the muzzle", short(gun.pressure / 1e6), "MPa"],
      ["At the ear, in reality", decibels(peak).toFixed(0), "dB"],
      ["Kick", gun.kick.toFixed(1), "Ns"],
    ];
  }
  if (want.kind === "explosion") {
    const {peak, lasts} = chargeOf(want).blast(want.distance);
    return [
      ["Pressure there", short(peak / 1e3), "kPa"],
      ["At the ear, in reality", decibels(peak).toFixed(0), "dB"],
      ["The wave lasts", (lasts * 1e3).toFixed(1), "ms"],
      ["It takes to get there", (want.distance / SOUND).toFixed(2), "s"],
    ];
  }
  if (want.kind === "distant") return [["It takes to get there", (want.distance / SOUND).toFixed(1), "s"]];
  if (!("velocity" in want)) return [];
  const mach = want.velocity / SOUND;
  return [["Times the speed of sound", mach.toFixed(2), ""], ["So it", mach > 1 ? "cracks" : "only rushes", ""]];
}

/** What the finished sound itself is like. */
function heard(mono) {
  const block = RATE / 100, levels = [];
  for (let from = 0; from < mono.length; from += block) levels.push(Math.hypot(...mono.subarray(from, from + block)));
  const loudest = Math.max(...levels), last = levels.findLastIndex(level => level > loudest / 100);

  const size = roomFor(mono.length), {re, im} = forward(mono, size), power = re.map((one, k) => one * one + im[k] * im[k]);
  let left = power.reduce((sum, one) => sum + one, 0) / 2, middle = 0;
  while ((left -= power[middle]) > 0) middle++;
  return [["Half of it lies below", (middle * RATE / size).toFixed(0), "Hz"], ["Dies away in", ((last + 1) / 100).toFixed(1), "s"]];
}

/** How loud each pitch is at each moment, one byte each (0: `floor` dB below the loudest), lowest pitch first. */
function picture(mono, {columns = 360, rows = 88, low = 40, high = 16000, floor = -72} = {}) {
  const window = 1024, cells = new Uint8Array(columns * rows), grid = new Float64Array(columns * rows), piece = new Float64Array(window);
  let loudest = 1e-12;
  for (let column = 0; column < columns; column++) {
    const from = Math.floor(column / (columns - 1) * (mono.length - 1)) - window / 2;
    for (let i = 0; i < window; i++) piece[i] = (mono[from + i] ?? 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (window - 1)));
    const {re, im} = forward(piece, window), loud = re.map((one, k) => Math.hypot(one, im[k]));
    for (let row = 0; row < rows; row++) {
      const at = low * (high / low) ** (row / (rows - 1)) / (RATE / window), under = Math.floor(at);
      const level = loud[under] + (loud[under + 1] - loud[under]) * (at - under);
      grid[column * rows + row] = level;
      loudest = Math.max(loudest, level);
    }
  }
  grid.forEach((level, i) => cells[i] = Math.round(255 * Math.min(Math.max(1 - 20 * Math.log10(Math.max(level / loudest, 1e-9)) / floor, 0), 1)));
  return {columns, rows, low, high, floor, cells};
}

/** A WAV file, 16 bit, with 10 ms of silence ahead: a player that fades in would otherwise swallow the front. */
export function wav(sides, peak = 10 ** (-0.3 / 20)) {
  const ahead = RATE / 100, count = ahead + sides[0].length, wide = 2 * sides.length, file = new DataView(new ArrayBuffer(44 + count * wide));
  const text = (at, letters) => [...letters].forEach((letter, i) => file.setUint8(at + i, letter.charCodeAt(0)));
  text(0, "RIFF");
  file.setUint32(4, 36 + count * wide, true);
  text(8, "WAVEfmt ");
  file.setUint32(16, 16, true);
  file.setUint16(20, 1, true);
  file.setUint16(22, sides.length, true);
  file.setUint32(24, RATE, true);
  file.setUint32(28, RATE * wide, true);
  file.setUint16(32, wide, true);
  file.setUint16(34, 16, true);
  text(36, "data");
  file.setUint32(40, count * wide, true);
  sides.forEach((side, s) => side.forEach((one, i) => file.setInt16(44 + (ahead + i) * wide + 2 * s, Math.round(one * peak * 32767), true)));
  return new Uint8Array(file.buffer);
}

/** A name for that file. */
export const fileName = ({kind, from, take}, changed = false) =>
  [kind === "gun" ? "" : kind, from.toLowerCase().replaceAll("×", "x").replace(/[^a-z0-9.]+/g, "-").replace(/^[-.]+|-+$/g, ""), changed ? "changed" : "", take > 1 ? take : ""]
    .filter(Boolean).join("-") + ".wav";
