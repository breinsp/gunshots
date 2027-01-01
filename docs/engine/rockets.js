// Rockets and missiles as they are fired, and what shells and bombs sound like on their way down.
//
// None of them is a gun, and none has its crack. A charge throws a rocket out of its tube, which is a dull thump, or nothing does. Then its
// motor lights, all at once, and it roars all the way: a motor that leaves faster and faster, loudest half behind it, and an ear that hears
// each moment of it as late, as quiet, as deep and as dull as it is far away by then, twice: straight, and off the ground. Those two together
// are the whoosh. All of it is noise. Nothing in it rings, or it would be a bell, and no wave stands out from the others, or it would crackle.
//
// The figures come from real launches: what throws it out takes 50 to 70 ms; the motor is there within 5 ms, stays as loud for about a
// second, and is some 20 dB down after three.

import {Chance} from "./chance.js";
import {backward, forward, roomFor, spread} from "./fft.js";

const RATE = 44100, SOUND = 343, EAR = 1.7; // m, over the ground
const {PI, abs, acos, cos, exp, floor, log2, max, min, sin, sqrt, tanh} = Math;

/** `pull`: how hard it accelerates (m/s²). `burns`: s. `low`: Hz, below this its roar gets weaker, and a large nozzle is deep. `pop`: the charge
 *  that throws it out, and `out`: how fast that is (m/s). `lights`: after how long its motor does (s). `flare`: how hard that beats on the
 *  ground. `up`: m above the ground where it starts. `climbs`: degrees. `length`: s. `own`: who hears it from closest. */
export const ROCKETS = {
  "Rocket, from the shoulder": {pull: 420, burns: 0.75, low: 420, pop: 1.15, out: 90, lights: 0.11, flare: 0.7, up: 1.6, climbs: 6, length: 2.6, own: "shoulder"},
  "Heavy rocket, from the shoulder": {pull: 520, burns: 0.95, low: 300, pop: 1.4, out: 110, lights: 0.08, flare: 1, up: 1.6, climbs: 5, length: 2.9, own: "shoulder"},
  "Missile, from the shoulder": {pull: 340, burns: 2.1, low: 460, pop: 0.8, out: 25, lights: 0.27, flare: 0.6, up: 1.8, climbs: 35, length: 3.8, own: "shoulder"},
  "Missile, out of a tube": {pull: 190, burns: 1.8, low: 360, pop: 1.1, out: 60, lights: 0.16, flare: 0.7, up: 2.4, climbs: 4, length: 3.6, own: "inside"},
  "Small rocket, from the air": {pull: 720, burns: 0.95, low: 400, pop: 0, out: 5, lights: 0, flare: 0.6, up: 14, climbs: -3, length: 2.2, own: "inside"},
  "Missile, off a rail": {pull: 170, burns: 2.4, low: 250, pop: 0, out: 2, lights: 0, flare: 0.9, up: 14, climbs: 6, length: 4.2, own: "inside"},
  "Missile, from a jet": {pull: 290, burns: 2.6, low: 300, pop: 0, out: 2, lights: 0, flare: 0.7, up: 25, climbs: 2, length: 4, own: "inside"},
  "Rocket artillery, 227 mm": {pull: 330, burns: 1.9, low: 130, pop: 0, out: 0, lights: 0, flare: 1.4, up: 3, climbs: 40, length: 4.6, own: "inside"},
  "Rocket artillery, 122 mm": {pull: 480, burns: 1.1, low: 210, pop: 0, out: 0, lights: 0, flare: 1.1, up: 3, climbs: 35, length: 3.2, own: "inside"},
};

/** `away`: m. How much there is of what throws it out (`starts`), of the gas on the `ground`, and of what the `land` sends back.
 *  `fades`: how fast it gets quieter on its way. */
const HEARD = {
  near: {away: 30, starts: 1, ground: 1, land: 0.05, fades: 0.6},
  far: {away: 700, starts: 0.5, ground: 0.7, land: 0.3, fades: 0.85},
  shoulder: {away: 4, starts: 1.2, ground: 0.8, land: 0.04, fades: 0.4},
  inside: {away: 7, starts: 0.8, ground: 1.1, land: 0, fades: 0.45},
};

/** What goes round and round on the way: for a motor, below what its roar gets weaker (Hz), and for what only falls, where the air it tears is
 *  loudest (Hz), how many octaves wide that is, and how often (Hz) and how much it flutters. */
export const CARRIED = {
  "Motor of a rocket": {low: 380},
  "Motor of a missile": {low: 300},
  "Motor of rocket artillery": {low: 140},
  "Shell that falls": {tears: 820, wide: 1.1, flutters: 19, much: 0.3},
};

/** Right before they hit: where the whistle starts and ends (Hz), how `wide` it is (Hz), how often it `trembles` (Hz) and by how `much`, and how
 *  loud the `rush` around it is (dB) and where that has its `middle` (Hz). */
export const WHISTLES = {
  "Shell": {start: 2300, end: 1050, wide: 45, trembles: 11, much: 0.012, rush: -7, middle: 1500},
  "Bomb": {start: 1250, end: 480, wide: 28, trembles: 5.5, much: 0.02, rush: -9, middle: 700},
};
const LEAD = 0.8; // s until it hits, where a whistle is loudest

/** Noise whose loudness at each pitch is what `curve` says. */
export function band(noise, curve, size = roomFor(noise.length)) {
  const all = forward(noise, size);
  for (let k = 0; k <= size / 2; k++) {
    const gain = curve(k * RATE / size);
    all.re[k] *= gain;
    all.im[k] *= gain;
  }
  return backward(all, noise.length);
}
export const low = (hertz, steep = 2) => f => 1 / sqrt(1 + (f / hertz) ** (2 * steep));
const high = (hertz, steep = 2) => f => (f / hertz) ** steep / sqrt(1 + (f / hertz) ** (2 * steep));
export const hump = (hertz, wide) => f => exp(-0.7 * (log2(max(f, 1) / hertz) / wide) ** 2); // half as loud `wide` octaves away

function even(sound) {
  let sum = 1e-18;
  for (const one of sound) sum += one * one;
  const gain = 1 / sqrt(sum / sound.length);
  return sound.map(one => one * gain);
}

/** Slow and uneven, around 1. */
const swell = (count, hertz, much, chance) => even(band(chance.normal(count), low(hertz))).map(one => max(0.1, 1 + much * one));

/** What a rocket throws out: one wide roar of countless waves, none of which stands out. */
function gas(count, weaker, chance) {
  const deep = low(4 * weaker, 1), uneven = swell(count, 7, 0.09, chance);
  return even(band(chance.normal(count), f => (0.16 * deep(f) + high(weaker, 1)(f)) / sqrt(max(f, 30)) / sqrt(1 + (f / 7000) ** 2)))
    .map((one, i) => one * uneven[i]);
}

/** The way through the air takes the high tones, and its eddies let now these and now those through. `metres`: for each sample, how far it came. */
function throughAir(sound, metres, chance) {
  const size = 1024, step = 256, {length} = sound, all = new Float64Array(length + 3 * size), piece = new Float64Array(size);
  const window = piece.map((_, i) => sin(PI * (i + 0.5) / size) ** 2 * 2 * step / size);
  const thirds = Array.from({length: size / 2 + 1}, (_, k) => log2(max(k * RATE / size, 40) / 40) * 3), takes = thirds.map((_, k) => 0.0022 * (k * RATE / size / 1000) ** 1.5);
  const eddies = chance.normal(floor(max(...thirds)) + 2);
  for (let at = 0; at < length + size; at += step) {
    const way = metres[min(max(at - size / 2, 0), length - 1)], much = min(2.2, 0.8 + way / 180);
    for (let i = 0; i < size; i++) piece[i] = (sound[at - size + i] ?? 0) * window[i];
    const heard = forward(piece, size);
    for (let k = 0; k <= size / 2; k++) {
      const under = floor(thirds[k]), gain = 10 ** ((much * (eddies[under] + (eddies[under + 1] - eddies[under]) * (thirds[k] - under)) - takes[k] * way) / 20);
      heard.re[k] *= gain;
      heard.im[k] *= gain;
    }
    backward(heard, size).forEach((one, i) => all[at + i] += one);
    chance.normal(eddies.length).forEach((one, i) => eddies[i] = 0.88 * eddies[i] + 0.47 * one);
  }
  return all.slice(size, size + length);
}

/** What arrives of `fire` over a way of so many metres at each moment. The first of it, from `first` metres, arrives at once. */
function arriving(fire, metres, first) {
  const count = fire.length, heard = new Float64Array(count), came = new Float64Array(count);
  let made = 0, before = -1, after = (metres[0] - first) / SOUND;
  for (let i = 0; i < count; i++) {
    const now = i / RATE;
    while (made < count - 1 && after <= now) {
      before = after;
      made++;
      after = max(before, made / RATE + (metres[made] - first) / SOUND);
    }
    if (made === 0) {
      came[i] = metres[0];
      continue;
    }
    const at = min(max((now - before) / max(after - before, 1e-9), 0), 1);
    heard[i] = fire[made - 1] + (fire[made] - fire[made - 1]) * at;
    came[i] = metres[made - 1] + (metres[made] - metres[made - 1]) * at;
  }
  return [heard, came];
}

const loudest = sound => sound.reduce((most, one) => max(most, abs(one)), 1e-12);

function fired(rocket, heard, count, mix, chance) {
  const {burns, lights, pull, out} = rocket, {away} = heard, much = part => mix[part] ?? 1;
  const climbs = rocket.climbs * PI / 180, straight = new Float64Array(count), bounced = new Float64Array(count), fire = gas(count, rocket.low, chance);
  const wavers = even(band(chance.normal(count), low(2)));
  for (let i = 0; i < count; i++) {
    const lit = max(i / RATE - lights, 0), flown = out * i / RATE + (lit < burns ? 0.5 * pull * lit ** 2 : pull * burns * (lit - 0.5 * burns));
    const along = flown * cos(climbs), height = max(rocket.up + flown * sin(climbs), 0.5);
    straight[i] = sqrt(away ** 2 + along ** 2 + (height - EAR) ** 2);
    // Grass and stones never throw it back from quite the same spot, or it would sound like a pipe.
    bounced[i] = sqrt(away ** 2 + along ** 2 + (height + EAR) ** 2) + 0.07 * wavers[i];
    // It is loudest half behind it, which is where the ear soon is. The motor is hardest at first, and burns out slowly.
    const behind = acos(min(max((along * cos(climbs) + (height - EAR) * sin(climbs)) / straight[i], -1), 1)) * 180 / PI;
    fire[i] *= i / RATE < lights ? 0 : 10 ** (exp(-(((behind - 45) / 30) ** 2)) / 4) * (1 - exp(-lit / 0.002)) * (1 + 0.25 * exp(-lit / 0.2)) / (1 + exp((lit - burns) / 0.07));
  }
  const first = straight[0], all = new Float64Array(count);
  for (const [way, loud, dull] of [[straight, 1, 0], [bounced, 0.5, 1800]]) {
    const [came, metres] = arriving(fire.map((one, i) => one * (first / way[i]) ** heard.fades), way, first), air = throughAir(came, metres, chance);
    (dull ? band(air, low(dull, 1)) : air).forEach((one, i) => all[i] += much("roar") * loud * one);
  }
  // As it lights, the gas beats on the ground. And what throws it out: a burst that is over at once, and what is left of it in the tube.
  const beats = even(band(chance.normal(count), hump(0.2 * rocket.low + 25, 1.1))), lit = Math.trunc(lights * RATE);
  const bursts = even(band(chance.normal(count), f => low(3500, 1)(f) * f / sqrt(f ** 2 + 150 ** 2) / max(f, 60) ** 0.4));
  for (let i = 0; i < count; i++) {
    const at = i / RATE, since = (i - lit) / RATE;
    if (since >= 0) all[i] += much("ground") * 0.75 * rocket.flare * heard.ground * beats[i] * (1 - exp(-since / 0.008)) * exp(-since / 0.2);
    all[i] += much("pop") * rocket.pop * heard.starts * bursts[i] * (1 - exp(-at / 0.0015)) * (exp(-((at / 0.07) ** 3)) + 0.4 * exp(-at / 0.18));
  }
  const sound = away > 300 ? band(all, low(1100, 1)) : all, land = heard.land * much("land");
  if (!land) return sound;
  // What hills send back is spread out until nothing is left of its shape.
  const back = band(spread(sound, chance.normal(count).map((one, i) => one * (1 - exp(-i / RATE / 0.25)) * exp(-i / RATE / 0.7))).slice(0, count), low(500, 1));
  const [most, mostBack] = [loudest(sound), loudest(back)];
  return sound.map((one, i) => one / most + land * back[i] / mostBack);
}

/** How loud it is, without its waves. */
const smooth = sound => band(sound.map(one => one * one), low(1 / (2 * PI * 0.03), 1)).map(one => sqrt(max(0, one)));

const ended = (sound, drive, fades, gain = 0.8) => {
  const first = sound[0].slice(0, RATE).map(abs).sort(), at = gain * 10 ** (drive / 20) / (first[floor(0.99 * (first.length - 1))] || 1), count = sound[0].length, last = fades * RATE;
  return sound.map(side => side.map((one, i) => tanh(one * at * (i > count - last ? cos((i - count + last) / last * PI / 2) ** 2 : 1))));
};
const tilted = tone => f => 10 ** (tone * log2(max(f, 30) / 1000) / 20);

/** `of`: one of ROCKETS. `listener`: near, far or own. An ear each, if it is one's own. */
export function launch(of, {listener = "near", size = 1, seconds = 0, drive = 0, tone = 0, mix = {}, seed = 1} = {}) {
  const made = ROCKETS[of], rocket = {...made, low: made.low / size ** 0.7, burns: made.burns * size ** 0.5}, place = listener === "own" ? rocket.own : listener;
  const count = floor((seconds || rocket.length * size ** 0.3) * RATE), chance = new Chance(seed * 41 + 3), sound = fired(rocket, HEARD[place], count, mix, chance);
  const wide = (hertz, octaves) => even(band(chance.normal(count), hump(hertz, octaves)));
  let sides = [sound];
  if (place === "shoulder") { // right past the ear, and then away ahead
    const level = smooth(sound);
    sides = [-1, 1].map(turn => {
      const air = wide(500, 2);
      return sound.map((one, i) => one * (1 + 0.25 * turn * exp(-i / RATE / 0.35)) + 0.3 * air[i] * level[i]);
    });
  } else if (place === "inside") { // the walls let the deep part in, and everything in there shakes
    const walls = band(sound, low(260, 1)), loose = wide(420, 0.9), level = smooth(sound), middle = walls.map((one, i) => one + 0.1 * sound[i] + 0.1 * loose[i] * level[i]), heard = smooth(middle);
    sides = [0, 1].map(() => {
      const shakes = wide(300, 1.5);
      return middle.map((one, i) => one + 0.12 * shakes[i] * heard[i]);
    });
  }
  return ended(tone ? sides.map(side => band(side, tilted(tone))) : sides, drive, 0.25);
}

/** `of`: one of CARRIED. Three seconds that begin as they end. */
export function carried(of, {size = 1, drive = 0, tone = 0, seed = 1} = {}) {
  const count = 131072, chance = new Chance(seed * 43 + 5), {low: weaker, tears, wide, flutters, much} = CARRIED[of];
  let sound;
  if (weaker) sound = gas(count, weaker / size ** 0.7, chance);
  else {
    const torn = swell(count, flutters, much, chance), slow = swell(count, 2, 0.15, chance);
    sound = even(band(chance.normal(count), hump(tears / size ** 0.7, wide))).map((one, i) => one * torn[i] * slow[i]);
  }
  return ended([tone ? band(sound, tilted(tone)) : sound], drive, 0)[0];
}

/** `of`: one of WHISTLES. It hits after 0.8 s, and goes on for a moment in case that comes late. */
export function whistle(of, {size = 1, drive = 0, tone = 0, mix = {}, seed = 1} = {}) {
  const made = WHISTLES[of], count = floor((LEAD + 0.3) * RATE), chance = new Chance(seed * 47 + 9), higher = (1 + 0.04 * ((seed + 2) % 3 - 1)) / size ** 0.5, turns = chance.one(0, 6);
  const wavers = chance.normal(8), pitch = new Float64Array(count), loud = (gone, points) => {
    const next = points.findIndex(([at]) => at >= gone);
    if (next <= 0) return 10 ** ((next ? points.at(-1)[1] : points[0][1]) / 20);
    const [[from, low], [until, high]] = [points[next - 1], points[next]];
    return 10 ** ((low + (high - low) * (gone - from) / (until - from)) / 20);
  };
  for (let i = 0; i < count; i++) {
    const at = i / RATE, step = at / 0.2, under = floor(step);
    pitch[i] = higher * made.start * (made.end / made.start) ** ((at / LEAD) ** 1.6) * (1 + made.much * sin(2 * PI * made.trembles * at + turns) + 0.01 * (wavers[under] + (wavers[under + 1] - wavers[under]) * (step - under)));
  }
  // Noise let through in a narrow band that moves: a clean note would be a toy.
  const moving = (by, wide) => {
    const [a, b] = [0, 1].map(() => band(chance.normal(count), low(wide)));
    let turn = 0;
    return even(a.map((one, i) => {
      turn += 2 * PI * pitch[i] * by / RATE;
      return one * cos(turn) - b[i] * sin(turn);
    }));
  };
  const tone1 = moving(1, made.wide), above = moving(2.02, 2.5 * made.wide), air = even(band(chance.normal(count), f => high(made.middle * 0.5)(f) * low(made.middle * 2)(f)));
  const rush = (mix.rush ?? 1) * 10 ** (made.rush / 20), much = mix.whistle ?? 1, sound = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const gone = i / RATE / LEAD;
    sound[i] = much * loud(gone, [[0, -26], [0.2, -12], [0.6, -4], [1, 0], [1.4, 0]]) * (tone1[i] + 0.16 * above[i]) + rush * loud(gone, [[0, -36], [0.3, -20], [0.7, -7], [1, 0], [1.4, 0]]) * air[i];
  }
  const gain = 0.5 * 10 ** (drive / 20), last = 0.2 * RATE;
  return (tone ? band(sound, tilted(tone)) : sound).map((one, i) => tanh(gain * one) * (i > count - last ? cos((i - count + last) / last * PI / 2) ** 2 : 1));
}
