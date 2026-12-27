// Works out what a gun, a bullet going by or an explosion sounds like from what it is.
//
// Nothing recorded is played: calibre, bullet, powder and barrel go in, and the pressure at an ear somewhere comes out.
// Only the constants in FIT were set by comparing with recordings.
//
//   1. In the barrel. The powder's gas expands behind the bullet. That gives the muzzle velocity, and what is left
//      of the pressure when the bullet lets go of it.
//   2. At the muzzle. That gas bursts out: a blast wave, the roar of the jet behind it, and a second, softer blast
//      when it catches fire in the open. An explosive has only the wave, and splinters cracking away.
//   3. On the way. The wave weakens and lengthens, air swallows its highs, the ground and everything standing
//      around throw it back.
//   4. At the ear, or the microphone. Beyond about 120 dB nothing sounds louder any more, only fuller: whatever is above that is
//      pressed into it. This is why a big rifle right at one's cheek roars and the same rifle far away claps. The boom
//      of a big gun does that to itself only, and leaves its crack alone.
//
// The same input gives the same samples.

import {backward, forward, roomFor, spread} from "./fft.js";
import {Chance} from "./chance.js";

export const RATE = 44100;
const FINE = 2 * RATE; // what everything is worked out at: a shock is over in ten samples of this
const BANG = 10584; // samples a shot itself is over in, as far as an echo of it goes
const LONGEST = 26460; // and until nothing at all is left of it but the land

export const SOUND = 343; // m/s
const AIR = 101325; // Pa
const QUIET = 2e-5; // Pa, 0 dB

// Powder gas.
const GAMMA = 1.24;
const POWDER = 4.17e6; // J/kg, what it can give up in all
const AFTERBURN = 3.0e6; // J/kg, what is still in the smoke: half of it burns only once it meets air
const COVOLUME = 1.0e-3; // m3/kg, the room its molecules take up themselves
const USEFUL = 0.75; // of the work the gas does, the bullet gets this much; the rest is friction
const INTO_STEEL = 0.2; // of the powder's energy, heating the barrel

const BLAST = 0.16; // fitted once, so that a 5.56 carbine gives the 160 dB at the firer's ear that are measured there
const FORWARD = 0.78; // how much further a muzzle blast reaches ahead than to the rear (Fansler)
const FORWARD_BRAKED = 0.40; // a brake turns the gas sideways and back

// The ear.
const EASY = 1.0; // Pa, 94 dB: up to here it hears things as they are
const SHUT = 0.2; // s, likewise behind a big gun. If it opened any sooner, the echoes would make one long roar of the bang.
const DRIVEN = 5.7; // dB more pressure for one more past the ceiling
const WORKS = 0.05; // of the ceiling: the bolt

// All of the above is so loud that an ear, or a loudspeaker, can hardly tell a pistol from a rifle by it. What does
// tell them apart is made larger than life: a gun with this much left in its smoke, and this wide, sounds as it is,
// and bigger ones are drawn that much deeper and longer again.
const PLAIN_ENERGY = 2200, PLAIN_BORE = 7.62; // J, mm
const USUAL = 1350; // Hz, likewise for the pitch of the roar

// Each pitch is heard at a place of its own in the ear. For a small gun, which is nearly all crack, that makes no
// difference, and it goes through in one piece. The boom of a big one would flatten its crack, so there boom, body and
// crack go through one by one: up to what pitch (Hz), how far past the ceiling and how loud (1: as in one piece).
const WHOLE = [{driven: 1, loud: 1}];
const APART = [{below: 250, driven: 1, loud: 1}, {below: 1500, driven: 0.6, loud: 1}, {driven: 3.2, loud: 2.5}];
const BIG = 1.6; // the size from which on they are quite apart
const FLOODED = 155, SPARED = 125; // dB: as long as it is that loud. From far away the boom drowns nothing any more.
const LONGEST_BOOM = 100; // ms: or the biggest would do nothing but boom
const LATEST = 14; // ms: or one would pull the trigger of a big one and wait
const UNFELT = 112; // dB: below that a blast is only heard
const CANNON = 50e3, HUGE = 14e6; // J left in the smoke: from here on a gun is a cannon, and a tank's is wholly one
const BODY = 3, TORN = 0.8; // how much more of a cannon there is between boom and crack, and above, for a tenth of a second. Or it is a thud with a hiss on top.
const DARK = 600; // Hz: from here up, less and less of a big gun comes back from the land. It cracks once and then rolls.

// Fitted by computer, all at once, until guns of seven kinds came out like studio recordings of such guns: how loud each
// pitch is, from the first millisecond to the first second. The same few numbers hold for every gun. What one makes of them
// follows from its cartridge and its barrel. "Grows" and the like are powers of the energy left in the smoke: Gun.grown().
export const FIT = {
  lead: 9.7, leadGrows: 0.31, // ms from the first crackle to the blast
  early: 0.35, earlyFor: 10, earlyLow: 200, earlyHigh: 2300, // that crackle: how loud, over how many ms it swells, between what pitches
  wide: 0.33, // how much a wide barrel counts for in what grows
  boom: 0.9, boomGrows: 0.074, boomPitch: 48, boomFalls: 61, boomSoon: 8.6, boomDeepens: 0.23, // it ends at that many Hz, starts that much higher, and falls in ms
  boomFor: 50, boomLonger: 0.77, // ms
  full: 1.2, fuller: 0.4, hard: 5, // how far past the ceiling it all goes, more for a big one, and how suddenly that is the end
  roar: 0.64, roarPitch: 0.92, roarBelow: 0.2, roarAbove: 1.1, roarFor: 0.26, roarLonger: -0.26, // how steeply its pitches fall off to both sides; how long it is
  flare: 1.4, ringing: 2, hollow: 0.39, pipe: 0.19,
  voice: 0.3, // dB an octave: how much darker a big gun is drawn than it is
  apart: 0.45, // how much of a big gun is heard in parts
  eased: 1.9, opens: 79, // the ear; ms
  bass: 0.35, treble: 2, middle: -0.46, // the microphone
  tail: 1, tailGrows: 0.6, tailFor: 1.1, land: 3.9, // what comes back
  tailLow: 89, tailDeepens: 0.03, tailDull: 20000, tailDuller: 330, // Hz, below which too little stands around to throw it back; Hz, m
  tailAir: 2.6, // times as much air as there is, for all that leaves and wind take
  hushedBoom: 0.05, hushedTail: 0.4, hushedThud: 0.35, hushedRoar: 0.4, bared: 0.1, hushedEase: 1.15, // of a silencer's dB, what these lose
  tear: 0.22, bolt: 0.75,
};

const {PI, abs, cos, exp, log, log2, max, min, sin, sqrt} = Math;
const clip = (x, low, high) => min(max(x, low), high);
const steps = seconds => Math.trunc(seconds * FINE + 1e-6);

/** How much of each part is let in. 1 is what was worked out; anything else is taste. */
export const PURE = {
  wave: 1, // the blast wave
  roar: 1, // the jet, or the rolling fireball, behind it
  fire: 1, // the smoke catching fire
  ring: 1, // the barrel
  crack: 1, // what the gun's own bullet tears open on its way
  thud: 1, // the boom one feels
  works: 1, // the action, and the crackle ahead of the blast
  drive: 0, // dB: how much further past its ceiling the ear is driven
  tone: 0, // dB an octave: brighter, or below 0 darker
};

/** What stands around: walls that answer, and rough ground, trees and slopes that murmur. */
export const CAMP = {
  walls: 9,
  nearest: 14, // m there and back
  hard: 0.35, // how much of it a wall gives back
  yard: 9, // m until the nearest surroundings have had their say
  close: 1.1, // and how much that is
  rough: 0.4,
  open: 420, // m until there is a third left
  hills: 3,
};
export const ACROSS = {...CAMP, close: 0.45, rough: 0.22}; // from out in the open one hears less of that


// --- What is fired ---

/**
 * A gun: `bore` (mm), `bullet` (g), `powder` (g), `case` (cm3 of room for the powder), `barrel` (mm),
 * `action` ("gas", "blowback", "pistol", "manual": nothing moves by itself, "open": a tube without a breech),
 * `interval` (s between two shots: how fast the action has to run), `brake`,
 * `flash` (how much of the smoke catches fire: 0 with a good flash hider, 1 for a short barrel),
 * `silencer` (dB off the blast), `hollow` (how much more than usual its barrel rings, like a bottle).
 */
export class Gun {
  constructor(about) {
    Object.assign(this, {action: "gas", interval: 0.1, brake: false, flash: 0.5, silencer: 0, hollow: 0, mix: PURE}, about);

    const bore = PI / 4 * (this.bore * 1e-3) ** 2;
    const chamber = this.case * 1e-6, room = chamber + bore * this.barrel * 1e-3;
    const powder = this.powder * 1e-3, bullet = this.bullet * 1e-3;
    const energy = powder * POWDER;
    const work = energy * (1 - (chamber / room) ** (GAMMA - 1));
    const velocity = sqrt(2 * work * USEFUL / (bullet + powder / 3));
    const left = this.action === "open"
      ? energy * (1 - INTO_STEEL) * 0.9 // most of it leaves by the back
      : max(energy * (1 - INTO_STEEL) - work, 0.02 * energy); // a long, wide barrel uses nearly all of it up
    const pressure = (GAMMA - 1) * left / (room - COVOLUME * powder);
    const gas = sqrt(GAMMA * pressure * room / powder);
    Object.assign(this, {
      velocity, // of the bullet, m/s
      pressure, // when it leaves, Pa
      speed: max(gas, velocity), // of the gas, m/s
      left, // energy in it, J
      room, // it fills, m3
      area: bore, // m2
    });
  }

  /** m: the size of the blast. Everything about it scales with this. */
  get reach() {
    const power = GAMMA / (GAMMA - 1) * this.pressure * this.area * this.speed * (1 + (GAMMA - 1) / 2);
    return sqrt(power / (AIR * SOUND)) * 10 ** (-this.silencer / 22);
  }

  /** How high (Pa) and how long (s) the wave is `distance` m away, `angle` degrees off the way it was fired. */
  blast(distance, angle) {
    const turned = angle * PI / 180, ahead = this.brake ? FORWARD_BRAKED : FORWARD;
    const reach = this.reach * (ahead * cos(turned) + sqrt(1 - (ahead * sin(turned)) ** 2));
    const far = max(distance / reach, 1);
    return {peak: BLAST * AIR * far ** -1.1, lasts: 0.26 * this.reach / SOUND * (1 + 0.12 * log(far))};
  }

  /** How much bigger than an ordinary one it is made to sound. */
  get size() {
    return clip((this.left / PLAIN_ENERGY) ** (1 / 3) * (this.bore / PLAIN_BORE) ** 0.8, 0.5, 2.3);
  }

  /** How much there is behind it, next to a rifle, to some power. */
  grown(power, hushed = FIT.hushedBoom) {
    return clip(this.left * 10 ** (-hushed * this.silencer / 20) / 2500 * (this.bore / 7.62) ** FIT.wide, 0.01, 40) ** power;
  }

  /** How much of its boom a silencer lets out: it swallows most of the gas that would shove the air aside. */
  get hushed() {
    return 10 ** (-FIT.hushedThud * this.silencer / 20);
  }

  /** How far the bullet's own crack is out from under the blast that usually covers it: 0 without a silencer, 1 with a good one. */
  get bared() {
    return 1 - 10 ** (-this.silencer / 20);
  }

  /** How far its boom, body and crack are heard apart: 0 for a pistol, 1 for a big rifle. */
  get apart() {
    return clip(log2(this.size) / log2(BIG), 0, 1);
  }

  /** How much of a cannon it is: 0 for whatever one can carry, 1 for a tank's. What was fitted to rifles is stretched by this. */
  get vast() {
    return this.action === "open" ? 0 : clip(log(this.left / CANNON) / log(HUGE / CANNON), 0, 1);
  }

  /** Hz: what its barrel rings at, full of hot gas. */
  get note() {
    return 0.55 * this.speed / (4 * (this.barrel + 0.3 * this.bore) * 1e-3);
  }

  /** An ear driven to its limit hears every gun as the same roar. This is what it still makes out through it: big
   *  ones dark, small ones bright, and the pipe, which is loud at its note and three times that, and hollow in between. */
  get voice() {
    const tilt = -FIT.voice * log2(this.size), {note} = this;
    return pitch => {
      const dark = clip(tilt * log2(pitch / 700), -1.5, 5.5), off = log2(pitch / note);
      const pipe = 5 * exp(-((off / 0.35) ** 2)) - 5 * exp(-(((off - 1) / 0.35) ** 2)) + 3 * exp(-(((off - 1.6) / 0.3) ** 2));
      return 10 ** ((dark + FIT.pipe * pipe) / 20);
    };
  }

  /** The land around it, of which a small one does not wake much. */
  wakes(land) {
    const woken = min(this.size, 1), {vast} = this; // the blast of a cannon wakes the next valley, too
    return {...land, yard: land.yard * woken * FIT.tailFor * (1 + vast), open: land.open * (1 + vast), rolls: 1 + 2.5 * vast,
      rough: land.rough * woken * (1 + 0.8 * vast) * FIT.land * 10 ** (-FIT.hushedTail * this.silencer / 20), close: land.close * (1 - 0.5 * vast) * FIT.tail * this.grown(FIT.tailGrows, 0) * 10 ** (-FIT.hushedTail * this.silencer / 20),
      air: FIT.tailAir, dull: FIT.tailDull, duller: FIT.tailDuller, low: FIT.tailLow / this.grown(FIT.tailDeepens) / (1 + 1.2 * vast)};
  }

  /** N s: what the shoulder gets. */
  get kick() {
    return this.action === "open" ? 0 : (this.bullet * this.velocity + this.powder * 1250) * 1e-3;
  }

  /** s: the more there is, the longer it rolls. */
  get lasts() {
    return clip(1.5 + 2.2 * this.reach, 1.6, 3.6) + 2.9 * this.vast;
  }
}

/** An explosive: `tnt` (kg) and `casing` (how many splinters it throws). */
export class Charge {
  constructor(about) {
    Object.assign(this, {casing: 1, mix: PURE}, about);
  }

  /** Kinney and Graham's fit to measured explosions. */
  blast(distance) {
    const size = this.tnt ** (1 / 3), z = max(distance / size, 0.3);
    const peak = AIR * 808 * (1 + (z / 4.5) ** 2)
      / sqrt((1 + (z / 0.048) ** 2) * (1 + (z / 0.32) ** 2) * (1 + (z / 1.35) ** 2));
    const lasts = 0.98 * size * (1 + (z / 0.54) ** 10)
      / ((1 + (z / 0.02) ** 3) * (1 + (z / 0.74) ** 6) * sqrt(1 + (z / 6.9) ** 2));
    return {peak, lasts};
  }
}


// --- Building blocks ---

export const decibels = pascal => 20 * Math.log10(pascal / QUIET);
const noise = (count, seed) => new Chance(seed).normal(count);

/** A new sound of `count` samples, each told its time in s. */
function drawn(count, at) {
  const sound = new Float64Array(count);
  for (let i = 0; i < count; i++) sound[i] = at(i / FINE, i);
  return sound;
}

/** `other` on top of `sound`, as far as it goes. */
function add(sound, other, loud = 1) {
  const count = min(sound.length, other.length);
  for (let i = 0; i < count; i++) sound[i] += loud * other[i];
  return sound;
}

/** With silence behind it, or cut off, so that it is `count` long. */
function resized(samples, count) {
  const sound = new Float64Array(count);
  sound.set(samples.subarray(0, count));
  return sound;
}

function peakOf(sound) {
  let peak = 0;
  for (const one of sound) if (abs(one) > peak) peak = abs(one);
  return peak;
}

/** `samples` with every pitch turned by `gain`, a function of Hz. */
function shaped(samples, gain) {
  const {length} = samples, size = roomFor(length + steps(0.05)), parts = forward(samples, size); // room to die away in
  for (let k = 0; k <= size / 2; k++) {
    const loud = gain(max(k * FINE / size, 1e-3));
    parts.re[k] *= loud;
    parts.im[k] *= loud;
  }
  return backward(parts, length);
}

function band(samples, low, high, order = 2) {
  return shaped(samples, pitch =>
    (low > 0 ? 1 / sqrt(1 + (low / pitch) ** (2 * order)) : 1) * (high > 0 ? 1 / sqrt(1 + (pitch / high) ** (2 * order)) : 1));
}

function level(samples) {
  let sum = 0;
  for (const one of samples) sum += one * one;
  const usual = sqrt(sum / samples.length);
  return samples.map(one => one / usual);
}

/** What the air leaves of each pitch (ISO 9613-1 at 15 degrees and 60 % humidity, by two relaxations). */
const OXYGEN = 1.07e-1 * exp(-3352 / 288), NITROGEN = 1.275e-2 * exp(-2239 / 288);
function swallowed(pitch, metres) {
  const square = pitch * pitch;
  return exp(-metres * (1.84e-11 * square + OXYGEN * square / (320 + square / 320) + NITROGEN * square / (31000 + square / 31000)));
}

/** A blast wave: up at once, down through nothing, and slowly back (Friedlander). */
function pulse(at, peak, lasts) {
  const rise = 1.5 / FINE, since = max(at - rise, 0) / lasts;
  return peak * clip(at / rise, 0, 1) * (1 - since) * exp(-since);
}

/** What a fast bullet drags along: up at once, straight down to as far below, and back (an N). */
function shock(at, peak, lasts) {
  const rise = 1.2 / FINE;
  return peak * (clip(at / rise, 0, 1) * (1 - 2 * clip((at - rise) / lasts, 0, 1)) + clip((at - rise - lasts) / rise, 0, 1));
}

function delayed(samples, seconds) {
  const later = new Float64Array(samples.length), start = steps(seconds);
  if (start < samples.length) later.set(samples.subarray(0, samples.length - start), start);
  return later;
}


/** From FINE to RATE: only what can still be heard is put together again. */
function halved(samples) {
  const size = roomFor(samples.length + steps(0.01)), parts = forward(samples, size), quarter = size / 4;
  for (let k = 0; k <= quarter; k++) {
    const keep = 0.5 / sqrt(1 + (k * FINE / size / 19000) ** 12);
    parts.re[k] *= keep;
    parts.im[k] *= k < quarter ? keep : 0;
  }
  return backward({...parts, size: size / 2}, Math.ceil(samples.length / 2));
}


// --- At the muzzle ---

/** The pressure `distance` m off, with nothing else in the world. */
function muzzle(gun, count, distance, angle, seed, rings = 1) {
  const {mix, size, note} = gun, blast = gun.blast(distance, angle), {peak} = blast;
  const lasts = blast.lasts * size ** 0.5;
  const heard = drawn(count, at => mix.wave * pulse(at, peak, lasts));

  // The barrel empties behind the wave: a jet faster than sound, whose roar is centred on a pitch its size sets.
  const empties = gun.room / (0.6 * gun.area * gun.speed) * size ** 0.5 * FIT.roarFor * gun.grown(FIT.roarLonger) * (1 + 20 * gun.vast) // so much gas takes its time
    * 10 ** (-FIT.hushedRoar * gun.silencer / 20); // and what cools down in a silencer is soon done roaring
  const wide = gun.bore * 1e-3 * sqrt(max(gun.pressure / AIR, 1));
  const pitch = clip(USUAL * (0.2 * gun.speed / wide / USUAL) ** 1.5 / size ** 0.5, 420, 3500) * FIT.roarPitch;
  const roar = level(shaped(noise(count, seed), f => (f / pitch) ** FIT.roarBelow / (1 + (f / pitch) ** (FIT.roarBelow + FIT.roarAbove))));
  for (let i = 0; i < count; i++) {
    const at = i / FINE, jet = (1 + (GAMMA - 1) / 2 * at / empties) ** (-2 * GAMMA / (GAMMA - 1));
    heard[i] += mix.roar * FIT.roar * peak * roar[i] * jet * clip(at / (0.4 * lasts), 0, 1);
  }

  // The smoke is fuel. Where it meets air it goes up with a softer, longer push.
  const fire = mix.fire * FIT.flare * gun.flash * 0.5 * gun.powder * 1e-3 * AFTERBURN * 10 ** (-gun.silencer / 10);
  if (fire > 0) {
    const ball = (fire / AIR) ** (1 / 3), flicker = level(band(noise(count, seed + 1), 60, 900));
    const push = band(drawn(count, (at, i) => pulse(at, 1, 2.2 * ball / SOUND) * (1 + 0.8 * flicker[i])), 0, 0.9 * SOUND / ball, 1);
    add(heard, delayed(push, 0.0012 + ball / 1200), 0.045 * AIR * (ball / max(distance, ball)) ** 1.1 / peakOf(push));
  }

  // The barrel is a pipe with a stopped end, and the roar in it is loudest where it rings. The gas is hot, so it
  // rings higher than it would when blown like a flute. Only for a few swings: it is wide open at the other end.
  const ring = level(shaped(noise(count, seed + 2), f => {
    let sum = 0;
    for (const odd of [1, 3, 5]) sum += 1 / (1 + (2.5 * (f / note / odd - odd * note / f)) ** 2) / odd;
    return sum;
  }));
  const loud = rings * FIT.ringing * mix.ring * (0.2 + FIT.hollow * gun.hollow) * min(note / 600, 1) ** 0.7; // a low one goes on for longer, not louder
  for (let i = 0; i < count; i++) {
    const at = i / FINE;
    heard[i] += loud * peak * ring[i] * exp(-at / (3 * empties + 4 / note)) * clip(at * note, 0, 1);
  }
  const fades = 0.6 * count; // or one hears where it was cut off
  for (let i = Math.ceil(fades); i < count; i++) heard[i] *= cos((i - fades) / (count - fades) * PI / 2) ** 2;
  return heard;
}

/** Samples until its blast itself is over. */
const bang = gun => Math.trunc(BANG * (1 + 3 * gun.vast));

/** What the land gets of that to throw back. */
function thrown(gun, count, angle, seed) {
  const sound = muzzle(gun, count, 1, angle, seed, 0.15), {apart} = gun;
  return apart > 0 ? shaped(sound, pitch => (1 + (pitch / DARK) ** 2) ** (-apart / 2)) : sound;
}

/** A bullet faster than sound goes off with its own crack, and the land it passes hands that back as one long tear.
 *  The pressure at the gun. */
function dragged(gun, count, seed) {
  const {velocity, bore} = gun;
  if (gun.action === "open" || velocity < 1.05 * SOUND) return new Float64Array(0);

  const chance = new Chance(seed), many = 20000, mach = velocity / SOUND;
  const peak = 0.53 * AIR * (mach ** 2 - 1) ** 0.125 * bore * 1e-3 / (0.1 * bore ** 0.25);
  const when = chance.uniform(0, min(1.2, (count - 1) / FINE - 0.02), many), loud = chance.normal(many);
  const train = new Float64Array(min(count, steps(1.22)));
  for (let n = 0; n < many; n++) {
    const spot = steps(when[n]) + 200;
    if (spot < train.length) train[spot] += loud[n] * sqrt(when[n] / 0.045 * exp(-when[n] / 0.03)) / 60;
  }
  const crack = new Float64Array(256);
  for (let n = 0; n < 12; n++) add(crack, drawn(256, at => shock(at, peak / 3.5, 0.00022 * bore / 7.62 * 0.55 * 1.12 ** n))); // each stone is another way off
  const torn = spread(train, crack).subarray(0, train.length);
  const tear = band(torn, 1100, 7500), all = gun.mix.crack * FIT.tear * min(gun.size, 1) * 0.4 ** gun.apart; // or it would hiss on behind a big one
  return tear.map(one => all * one);
}

/** The action, right under one's nose: the bolt against its stop at the back, and home again. */
const ACTIONS = { // when it is at the back and home again, in shares of the interval; how heavy; how long, m
  gas: [0.30, 0.62, 0.42, 0.20], blowback: [0.36, 0.74, 0.55, 0.16], pistol: [0.22, 0.46, 0.33, 0.12],
};
function works(gun, count, seed) {
  const sound = new Float64Array(count);
  if (!(gun.action in ACTIONS)) return sound;

  const chance = new Chance(seed), [back, home, moving, size] = ACTIONS[gun.action];
  const speed = 0.55 / max(gun.interval, 0.06); // m/s
  const rings = 1 - 0.85 * gun.bared; // with no blast to hide in, it would be heard that these are plain notes
  const all = gun.mix.works * FIT.bolt * WORKS * moving * speed, scrape = band(noise(min(count, steps(0.2)), seed + 5), 900, 7000);
  for (const [when, strength] of [[back, 1], [home, 1.25]]) {
    const start = when * min(gun.interval, 0.13), from = Math.ceil(start * FINE), end = min(count, from + steps(0.4)); // over by then
    const lowest = 230 / size * chance.one(0.9, 1.1); // a steel box this long, in Hz
    for (let number = 0; number < 9; number++) {
      const pitch = lowest * (1 + number * chance.one(0.55, 0.85)) ** 1.25, loud = rings * all * strength * chance.one(0.4, 1);
      for (let i = from; i < end; i++) {
        const since = i / FINE - start;
        sound[i] += loud * sin(2 * PI * pitch * since) * exp(-since * (90 + pitch / 28));
      }
    }
    for (let i = from; i < min(end, scrape.length); i++) {
      const since = i / FINE - start;
      if (since > 0) sound[i] += all * strength * 1.6 * scrape[i] * exp(-since / 0.004);
    }
  }
  return sound;
}

/** What is felt more than heard: the air itself shoved aside, a boom that falls in pitch and is suddenly over. That of
 *  a cannon has no pitch at all, or it would be a drum: so much gas tumbles over itself. It dies away instead of ending. */
function shoved(gun, count, seed) {
  const chance = new Chance(seed), {vast} = gun, long = min(FIT.boomFor * gun.grown(FIT.boomLonger), LONGEST_BOOM) * (1 + 0.9 * vast) / 1000 * chance.one(0.9, 1.1);
  const lowest = FIT.boomPitch / gun.grown(FIT.boomDeepens) * (1 + 0.5 * vast) * chance.one(0.92, 1.08);
  const soon = FIT.boomSoon / 1000 * (1 + 5 * vast) * chance.one(0.85, 1.15), ends = 2 - 0.7 * vast;
  const loud = gun.hushed * gun.mix.thud * FIT.boom * gun.grown(FIT.boomGrows) * (1 - 0.15 * vast), short = min(count, steps(3 * long * (1 + vast)));
  const uneven = level(band(noise(short, seed + 1), 25, 160)); // no two are alike
  const tumbling = vast ? level(shaped(noise(short, seed + 2), f => 1 / (1 + (28 / f) ** 4) / (1 + (f / 80) ** 2))) : null;
  let turned = chance.one(0.7, 1.4); // it hits at once
  return drawn(count, (at, i) => {
    if (i >= short) return 0;
    turned += 2 * PI * (lowest + FIT.boomFalls * exp(-at / soon)) / FINE;
    const push = vast ? (1 - 0.8 * vast) * sin(turned) + 0.95 * vast * tumbling[i] : sin(turned);
    return loud * (push + 0.35 * (1 - vast) * uneven[i]) * exp(-((at / long) ** ends)) * clip(at / 0.0003, 0, 1);
  });
}

/** s from the first crackle, of the lock, the primer and gas slipping past the bullet, to the blast. */
const leads = gun => min(FIT.lead * gun.grown(FIT.leadGrows), LATEST) / 1000;

/** That crackle. */
function crackle(gun, count, seed) {
  const lead = leads(gun), short = min(count, steps(lead + 0.01)), hiss = level(band(noise(short, seed), FIT.earlyLow, FIT.earlyHigh, 1));
  return drawn(count, (at, i) => i < short
    ? gun.mix.works * FIT.early * hiss[i] * exp(-abs(lead - at) / FIT.earlyFor * 1000) * clip(at / 0.0005, 0, 1) : 0);
}


// --- On the way ---

/** All that comes back, for a source and an ear `distance` apart. `sound(n)`: what is heard at 1 m, `n` telling one
 *  direction from another, as a jet roars differently in each. */
function answers(sound, distance, count, land, seed) {
  const chance = new Chance(seed), longest = count / FINE * SOUND + distance;

  // Everything that throws it back, as metres there and back, and how much of it.
  const paths = [], strengths = [];
  const answer = (path, strength) => { paths.push(path); strengths.push(strength); };

  // Fainter by the square, but more of them the further out; and in the end the trees have had it all.
  const many = 26000, far = chance.uniform((distance + 2.5) ** 2, longest ** 2, many), rough = chance.normal(many);
  for (let i = 0; i < many; i++) {
    const path = sqrt(far[i]);
    answer(path, rough[i] * land.rough * longest / sqrt(many) / (path / 2 + 3) ** 2 * exp(-path / land.open));
  }
  // The yard one stands in: the ground, the nearest walls, crates, bushes, one's own body, over and over.
  // (Drawn evenly and made fainter, not drawn more thinly: the last few of a thinning crowd are heard one by one.)
  const crowd = 30000, reach = 32 * land.yard, near = chance.uniform(0, reach, crowd), close = chance.normal(crowd);
  for (let i = 0; i < crowd; i++) {
    const there = exp(-near[i] / land.yard) + 0.025 * exp(-near[i] / land.yard / 3) * (1 - near[i] / reach) ** 2;
    answer(distance + near[i] + 0.5, close[i] * land.close / distance * sqrt(there * reach / land.yard / crowd));
  }
  // Walls: a few hard answers, each a little blurred, because a wall is not a mirror.
  const apart = chance.uniform(-0.3, 0.3, land.walls), blur = chance.uniform(0.004, 0.022, 6 * land.walls);
  const turned = chance.whole(3, 6 * land.walls);
  for (let i = 0; i < 6 * land.walls; i++) {
    const wall = Math.floor(i / 6), again = i % 6, path = distance + land.nearest * 1.33 ** (wall + apart[wall]);
    const blurred = path + again * blur[i] * path;
    answer(blurred, land.hard / blurred * 0.65 ** again * [1, 1, -0.7][turned[i]]);
  }
  // Slopes and tree lines, broadside to it: these make it roll.
  for (const centre of chance.uniform(180, 900, land.hills)) {
    const where = chance.normal(700), loud = chance.normal(700);
    for (let i = 0; i < 700; i++) answer(centre * (1 + 0.07 * where[i]), loud[i] * land.rough * (land.rolls ?? 1) * 0.05 / centre);
  }

  // What has come equally far, the air has dulled equally. The edges are blurred, or one would hear the steps.
  const rings = 14, first = distance + 6, last = longest * 1.2;
  const edges = Array.from({length: rings}, (_, i) => first * (last / first) ** (i / (rings - 1)));
  const blurs = chance.normal(paths.length), members = Array.from({length: rings + 1}, () => []);
  for (let i = 0; i < paths.length; i++) {
    const spot = Math.trunc((paths[i] - distance) / SOUND * FINE);
    if (spot < 0 || spot >= count) continue;
    const blurred = paths[i] * exp(0.12 * blurs[i]);
    let ring = 0;
    while (ring < rings && edges[ring] < blurred) ring++;
    members[ring].push(spot, strengths[i]);
  }

  const heard = new Float64Array(count);
  members.forEach((of, ring) => {
    if (!of.length) return;
    let from = count, to = 0;
    for (let i = 0; i < of.length; i += 2) {
      from = min(from, of[i]);
      to = max(to, of[i]);
    }
    const train = new Float64Array(to - from + 1);
    for (let i = 0; i < of.length; i += 2) train[of[i] - from] += of[i + 1];

    const one = sound(ring), before = steps(0.01); // what the air does to it reaches back a little, too
    const long = train.length + one.length + before, size = roomFor(long + before);
    const a = forward(train, size), b = forward(one, size);
    const metres = edges[min(ring, rings - 1)], dull = (land.dull ?? 11000) / (1 + metres / (land.duller ?? 90)), low = land.low ?? 0;
    for (let k = 0; k <= size / 2; k++) {
      const pitch = k * FINE / size, keep = swallowed(pitch, metres * (land.air ?? 1)) / sqrt(1 + (pitch / dull) ** 2) / (low ? sqrt(1 + (low / max(pitch, 1)) ** 6) : 1);
      const re = keep * (a.re[k] * b.re[k] - a.im[k] * b.im[k]);
      a.im[k] = keep * (a.re[k] * b.im[k] + a.im[k] * b.re[k]);
      a.re[k] = re;
    }
    const back = backward(a);
    for (let i = max(-before, -from), end = min(long, count - from); i < end; i++) heard[from + i] += back[i < 0 ? i + size : i];
  });
  return heard;
}

/** The wave and its bounce, which soft ground takes the highs out of. */
function ground(sound, distance, height = 1.6) {
  const bounced = Math.hypot(distance, 2 * height);
  return add(delayed(band(sound, 0, 2600, 1), (bounced - distance) / SOUND).map(one => one * 0.85 * distance / bounced), sound);
}


// --- At the ear ---

/** Past the ceiling it gets fuller, not louder. */
const pressed = (one, hard = 2.2) => one / (1 + abs(one) ** hard) ** (1 / hard);

/** An ear shuts down before a bang and opens again behind it: of all that is above EASY only 1 / `eased` gets through,
 *  so what rings on is heard far louder, next to the bang, than it is. */
function flinched(sound, slowly, eased = 1.7) {
  const block = Math.floor(FINE / 2000), blocks = Math.ceil(sound.length / block), turn = new Float64Array(blocks);
  const opens = exp(-block / FINE / slowly);
  let now = 0;
  for (let b = 0; b < blocks; b++) {
    now *= opens;
    for (let i = b * block; i < min((b + 1) * block, sound.length); i++) now = max(now, abs(sound[i]));
    turn[b] = -max(20 * Math.log10(max(now, 1e-9) / EASY), 0) * (1 - 1 / eased);
  }
  return sound.map((one, i) => {
    const at = clip(i / block - 0.5, 0, blocks - 1), under = min(Math.floor(at), blocks - 2);
    const quiet = blocks < 2 ? turn[0] : turn[under] + (turn[under + 1] - turn[under]) * (at - under);
    return one * 10 ** (quiet / 20);
  });
}

/** A gun is 160 dB and nobody plays it that loud. Turned down, the ear loses the bottom first: back in with it. */
const atHome = (f, {bass = 1.1, treble = 0.35, middle = 0} = {}) =>
  (1 + bass / (1 + (f / 85) ** 2)) * (1 + treble / (1 + (5200 / f) ** 4)) * 10 ** (middle * exp(-(log2(f / 600) ** 2) / 2) / 20) / sqrt(1 + (26 / f) ** 6);

/** `sound` cut up by pitch. Put together again it is what it was. */
function parted(sound, parts) {
  let rest = sound;
  return parts.map(({below}) => {
    if (!below) return rest;
    const part = shaped(rest, pitch => 1 / (1 + (pitch / below) ** 4));
    rest = rest.map((one, i) => one - part[i]);
    return part;
  });
}

/** What gets through to one, with each of the `parts` having the ear to itself. */
function through(sound, parts, {felt, voice, mix, opens, fit, lead, vast}) {
  const loudest = peakOf(sound), {eased} = fit;
  let side = sound;
  if (loudest > 0) { // or nothing is let in but what is felt
    // The louder it was, the further past its ceiling it drives the ear.
    const drive = 10 ** ((clip((decibels(loudest) - 78) / DRIVEN, 0.5, 24) + mix.drive) / 20) / peakOf(flinched(sound, opens, eased));
    side = new Float64Array(sound.length);
    parted(sound, parts).forEach((part, n) => {
      const {driven, loud} = parts[n];
      add(side, flinched(part, opens, eased).map(one => pressed(one * drive * driven)), loud);
      if (vast && n > 0) add(side, flinched(part, opens, eased).map((one, i) =>
        pressed(one * drive * driven) * vast * (n === 1 ? BODY : TORN) * exp(-i / FINE / 0.1)), loud);
      if (vast && n === 2) add(side, flinched(part, opens, eased).map((one, i) => // a cannon cracks once. Or it would only roar, and hiss for seconds
        pressed(one * drive * driven) * vast * (2.6 * exp(-i / FINE / 0.03) - 0.6)), loud);
    });
    side = shaped(side, pitch => atHome(pitch, fit) * (voice ? voice(pitch) : 1)
      * (mix.tone ? 10 ** (mix.tone * clip(log2(pitch / 700), -5, 5) / 20) : 1));
    const usual = fit.steady ? 2.2 * loudOf(side) : peakOf(side);
    side = side.map(one => one / usual);
    if (lead) side = delayed(side, lead); // only now, or how the ear flinches would hang on fractions of a ms
  }
  const all = new Float64Array(sound.length), full = fit.full ?? 1.9, {hard} = fit;
  for (const part of parted(felt ? side.map((one, i) => one + felt[i]) : side, parts)) add(all, part.map(one => pressed(one * full, hard)));
  return all;
}

/** How loud its loudest 30 ms are: steadier than one peak. */
function loudOf(sound) {
  const long = min(steps(0.03), sound.length), step = steps(0.005);
  let most = 0;
  for (let from = 0; from + long <= sound.length; from += step) {
    let sum = 0;
    for (let i = from; i < from + long; i++) sum += sound[i] * sound[i];
    most = max(most, sum);
  }
  return sqrt(most / long);
}

/** The pressure at one ear, at FINE, to samples at RATE. `felt`: what does not come through the air, as a part of
 *  the ceiling. `apart`: how much of it is heard in parts, and not in one piece. */
const PLAINLY = {eased: 1.7, opens: 45};
function finish(sound, fade, {felt = null, voice = null, mix = PURE, apart = 0, vast = 0, fit = PLAINLY, lead = 0} = {}) {
  const heard = new Float64Array(sound.length), opens = fit.opens / 1000, how = {felt, voice, mix, fit, lead, vast, opens: opens * max(SHUT / opens, 1) ** apart * (1 + vast)};
  apart *= clip((decibels(peakOf(sound)) - SPARED) / (FLOODED - SPARED), 0, 1);
  if (apart < 1) add(heard, through(sound, WHOLE, how), 1 - apart);
  if (apart > 0) add(heard, through(sound, APART, how).map(one => pressed(1.25 * one, fit.hard)), apart);
  const samples = halved(heard);
  const out = Math.trunc(fade * RATE), from = samples.length - out;
  for (let i = max(from, 0); i < samples.length; i++) samples[i] *= cos((i - from) / max(out - 1, 1) * PI / 2) ** 2;
  return samples;
}

/** `sides` made as loud as they can be, together. Silence stays silence. */
export function toPeak(sides) {
  const peak = max(...sides.map(peakOf));
  return peak > 0 ? sides.map(side => side.map(one => one / peak)) : sides;
}


// --- What is heard ---

/** One's own gun, at one's own cheek, for one of two ears (`side` 1 or 2). Both together go through `toPeak`. */
export function atTheCheek(side, gun, {seconds = gun.lasts, land = CAMP, seed = 1} = {}) {
  const count = steps(seconds), away = max(0.42 + gun.barrel * 1e-3, 0.7);
  const here = resized(ground(muzzle(gun, max(LONGEST, bang(gun)), away, 165, seed), away), count);
  // The land is in front, where it is louder.
  const ahead = number => thrown(gun, min(count, bang(gun)), 80, seed + 100 + number);
  add(here, answers(ahead, away, count, gun.wakes(land), seed + 10 * side));
  add(here, dragged(gun, count, seed + 20 + side), 1 - (1 - FIT.bared) * gun.bared);
  const lead = leads(gun), felt = delayed(add(works(gun, count, seed + 3), shoved(gun, count, seed + 4)), lead);
  add(felt, crackle(gun, count, seed + 6));
  return finish(here, seconds * 0.45, {felt, lead, voice: gun.voice, mix: gun.mix, apart: FIT.apart * gun.apart + 0.35 * gun.vast, vast: gun.vast, fit: heardFrom(1, gun)});
}

/** Tons of steel that come to rest against oil and springs: a dull knock without a note. Struck like a bell it would
 *  cling, and nobody hears that behind the shot. */
function knock(sound, start, size, loud, seed) {
  const from = steps(start), short = min(sound.length - from, steps(0.3)), pitch = 150 / size;
  if (short <= 0) return;
  const dull = level(shaped(noise(short, seed), f => 1 / (1 + (pitch / 3 / f) ** 4) / (1 + (f / pitch) ** 3)));
  for (let i = 0; i < short; i++) sound[from + i] += loud * dull[i] * exp(-i / FINE / (0.03 + 0.02 * size)) * clip(i / FINE / 0.003, 0, 1);
}

/** From inside the vehicle it is on, for one of two ears. The steel keeps all but the thump out. In here the gun runs back
 *  and home again. */
export function fromInside(side, gun, {seconds = gun.lasts, land = CAMP, seed = 1} = {}) {
  const count = steps(seconds), away = max(gun.barrel * 1e-3, 1), {vast} = gun;
  const steel = sound => shaped(sound, pitch => 0.03 + 0.03 * vast + 1 / (1 + (pitch / (210 + 240 * vast)) ** 2)); // that of a big one gets in everywhere
  const here = resized(steel(muzzle(gun, bang(gun), away, 150, seed)), count);
  add(here, steel(answers(number => thrown(gun, min(count, bang(gun)), 80, seed + 100 + number), away, count, gun.wakes(land), seed + 10 * side)));
  const metal = new Float64Array(count), wide = 0.35 + 0.65 * vast, loud = 0.11 * gun.mix.works * (0.5 + 0.5 * vast);
  knock(metal, 0.09 + 0.08 * vast, 1.1 * wide, loud, seed + 40); // all the way back
  knock(metal, 0.2 + 0.32 * vast, 0.8 * wide, 0.8 * loud, seed + 41); // and home
  // Four steel walls throw all of that about for a moment.
  const box = new Chance(seed + 50 + side), train = new Float64Array(steps(0.35));
  train[0] = 1;
  for (let n = 0; n < 900; n++) {
    const when = box.one(0.002, 0.34);
    train[steps(when)] += 0.11 * box.one(-1, 1) * exp(-when / 0.07);
  }
  const felt = add(spread(metal, train).subarray(0, count), shoved(gun, count, seed + 4));
  return finish(here, seconds * 0.45, {felt, voice: gun.voice, mix: gun.mix, apart: FIT.apart * gun.apart, fit: heardFrom(1, gun)});
}

/** The further away, the less there is to flatten: from there it is heard as it is. */
const AFAR = {full: 0.5, hard: 2.2, eased: 1.7, opens: 45, bass: 1.1, treble: 0.35, middle: 0};
const heardFrom = (near, gun) => ({steady: true, ...Object.fromEntries(Object.entries(AFAR).map(([key, far]) =>
  [key, far + (FIT[key] * (key === "full" ? max(gun.size, 1) ** FIT.fuller * (1 - 0.35 * gun.vast) : 1) - far) * near]).map(
  ([key, usual]) => [key, key === "eased" ? usual + (FIT.hushedEase - usual) * gun.bared : usual]))}); // an ear need not shut for a silenced one

/** Somebody else's, `distance` m away. */
export function shot(gun, distance, {seconds = gun.lasts, land = ACROSS, seed = 1, angle = 60} = {}) {
  const out = number => number ? thrown(gun, bang(gun), angle, seed + 100 + number) : muzzle(gun, bang(gun), 1, angle, seed + 100);
  const heard = awayFrom(out, distance, steps(seconds), gun.wakes(land), seed);
  if (gun.bared) add(heard, dragged(gun, heard.length, seed + 20), FIT.bared * gun.bared / max(distance / 4, 1) ** 0.75); // a silencer cannot take that away
  const near = clip((decibels(gun.blast(distance, angle).peak) - UNFELT) / (FLOODED - UNFELT), 0, 1);
  const felt = shoved(gun, heard.length, seed + 4).map(one => one * near);
  const {voice} = gun, airy = pitch => voice(pitch) * swallowed(pitch, distance / 3); // or the ear would put back what the air took
  return finish(heard, seconds * 0.45, {felt, voice: airy, mix: gun.mix, apart: FIT.apart * gun.apart + 0.35 * gun.vast, vast: gun.vast, fit: heardFrom(near, gun)});
}

export function explosion(charge, distance, {seconds = 3.4, land = ACROSS, seed = 1} = {}) {
  const {mix} = charge, {peak, lasts} = charge.blast(distance), count = steps(0.6);
  const ball = 1.7 * charge.tnt ** (1 / 3); // m, the hot gas

  const out = number => {
    // The gas swells, falls back and rolls up: a rumble a good deal longer than the wave.
    const rumble = level(shaped(noise(count, seed + 100 + number), f => 1 / (1 + (f * ball / 700) ** 1.3)));
    // Earth and splinters: hundreds of small cracks, all at once and then not.
    const chance = new Chance(seed + 200 + number), bits = new Float64Array(count);
    const spots = chance.exponential(0.045, Math.trunc(420 * charge.casing)).map(steps).filter(spot => spot < count);
    const strengths = chance.normal(spots.length);
    spots.forEach((spot, i) => bits[spot] += strengths[i]);
    const splinters = band(bits, 500, 6500);
    return drawn(count, (at, i) => peak * distance * (mix.wave * pulse(at, 1, lasts * 1.6)
      + mix.roar * 0.16 * rumble[i] * exp(-at / (0.035 + 0.03 * ball)) * clip(at / lasts, 0, 1)
      + 0.35 * splinters[i] * charge.casing));
  };
  return finish(awayFrom(out, distance, steps(seconds), land, seed + 5), seconds * 0.5, {mix});
}

function awayFrom(out, distance, count, land, seed) {
  const start = out(0);
  let direct = shaped(resized(start, start.length + steps(0.03)).map(one => one / distance), pitch => swallowed(pitch, distance));
  // Far off, wind and warm air have broken the one front into many.
  if (distance > 60) {
    const chance = new Chance(seed + 77), torn = new Float64Array(steps(0.00035 * distance / 2) + 1);
    const spots = chance.whole(torn.length, 26), loud = chance.uniform(0.2, 1, 26);
    spots.forEach((spot, i) => torn[spot] += loud[i] * exp(-spot / torn.length * 2));
    const all = sqrt(torn.reduce((sum, one) => sum + one * one, 0));
    direct = spread(direct, torn.map(one => one / all));
  }
  return add(answers(out, distance, count, land, seed + 9), ground(resized(direct, direct.length + steps(0.02)), distance));
}

/** A bullet going by `miss` m from the ear. `bore`, `length`: mm. */
export function passing(bore, length, velocity, miss, {seconds = 0.7, land = CAMP, seed = 1, mix = PURE} = {}) {
  if (velocity <= SOUND) return rush(velocity, miss, {seed, mix});

  // Whitham: how high and how long the shock of a slender body is.
  const count = steps(seconds), mach = velocity / SOUND, beta = mach ** 2 - 1, d = bore * 1e-3, l = length * 1e-3;
  const peak = 0.53 * AIR * beta ** 0.125 * d / (miss ** 0.75 * l ** 0.25);
  const lasts = 1.6 * 1.82 * mach * miss ** 0.25 * d / (SOUND * beta ** 0.375 * l ** 0.25); // measured ones are that much longer
  const wave = drawn(count, at => shock(at, peak, lasts));

  // It sweeps over the ground and everything on it at the bullet's own speed, so what comes back is one long tear.
  const height = 1.6, bounced = Math.hypot(miss, 2 * height), late = (bounced - miss) / SOUND * sqrt(beta) / mach;
  const heard = delayed(band(wave, 0, 5200, 1), late).map((one, i) => mix.wave * (wave[i] + one * 0.8 * (miss / bounced) ** 0.75));
  const chance = new Chance(seed), many = 1500, train = new Float64Array(count);
  const when = chance.exponential(0.017, many).map(one => min(one, count / FINE - 0.01) + 0.0008), loud = chance.normal(many);
  when.forEach((one, i) => train[steps(one)] += loud[i] * 0.05 / (1 + one * SOUND / 3.2));
  const short = wave.slice(0, steps(0.004));
  add(heard, band(spread(train, short).subarray(0, count), 0, 4500, 1), 2 * mix.crack);
  add(heard, answers(() => short.map(one => one * miss ** 0.75), 1, count, {...land, hills: 0, close: 0.05, hard: 0.05, rough: 0.08}, seed + 3));
  return finish(heard, seconds * 0.5, {mix});
}

/** Slower than sound there is no shock, only torn air: it swells, is there, and is gone. No note in it. */
function rush(velocity, miss, {seed, mix}) {
  const count = steps(0.36), air = noise(count, seed), ahead = band(air, 900, 5200);
  const behind = band(air, 450, 2600); // the same air going away is lower
  const wobble = level(band(noise(count, seed + 1), 20, 90));
  const sound = drawn(count, (at, i) => {
    const here = (at - 0.11) * velocity / max(miss, 0.6), gone = 1 / (1 + exp(-here * 3));
    return (ahead[i] * (1 - gone) + behind[i] * gone * 1.5) / sqrt(1 + here ** 2) ** 1.6 * (1 + 0.35 * wobble[i]);
  });
  const peak = peakOf(sound);
  return finish(sound.map(one => one / peak * 8), 0.1, {mix});
}
