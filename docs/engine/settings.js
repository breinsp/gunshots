// What can be changed. The page builds itself from this, and so does the command line.

import {CLOSE} from "./blast.js";
import {FALLS} from "./collapse.js";
import {MADE_OF, STRUCK} from "./distant.js";
import {HINGED} from "./doors.js";
import {SLOW} from "./slow.js";
import {CARRIED, ROCKETS, WHISTLES} from "./rockets.js";
import {CAMP} from "./sound.js";

const slide = (key, label, low, high, start, unit = "", {log = false, digits = 2, hint = "", when = null} = {}) =>
  ({type: "slide", key, label, low, high, start, unit, log, digits, hint, when});
const choose = (key, label, options, start, hint = "") => ({type: "choose", key, label, options, start, hint, when: null});
const turnOn = (key, label, hint = "") => ({type: "switch", key, label, start: false, hint, when: null});
const part = (key, label, hint, when = null) => slide(key, label, 0, 3, 1, "×", {hint, when});

export const SELF_LOADING = ["gas", "blowback", "pistol"];
const MINE = {listener: ["own"]}, THEIRS = {listener: ["other"]};

export const PLACES = {
  "Camp": CAMP,
  "Open field": {walls: 0, nearest: 14, hard: 0, yard: 5, close: 0.35, rough: 0.18, open: 700, hills: 1},
  "Town": {walls: 22, nearest: 9, hard: 0.6, yard: 14, close: 1.5, rough: 0.3, open: 260, hills: 0},
  "Forest": {walls: 0, nearest: 14, hard: 0, yard: 16, close: 1.3, rough: 0.9, open: 160, hills: 1},
  "Valley": {walls: 2, nearest: 60, hard: 0.3, yard: 9, close: 0.8, rough: 0.6, open: 900, hills: 8},
  "Indoors": {walls: 14, nearest: 3, hard: 0.8, yard: 3, close: 3, rough: 0, open: 100, hills: 0},
  "Nowhere": {walls: 0, nearest: 14, hard: 0, yard: 9, close: 0, rough: 0, open: 420, hills: 0},
};
export const LAND = Object.keys(CAMP);

const SURROUNDINGS = {name: "Surroundings", places: true, controls: [
  slide("close", "Echo close by", 0, 3, CAMP.close, "", {hint: "ground, crates, the nearest walls"}),
  slide("yard", "How far that reaches", 2, 30, CAMP.yard, "m", {digits: 1}),
  slide("walls", "Walls", 0, 30, CAMP.walls, "", {digits: 0, hint: "each gives one clear echo"}),
  slide("nearest", "Nearest wall", 3, 80, CAMP.nearest, "m", {digits: 0, hint: "there and back"}),
  slide("hard", "How hard they are", 0, 1, CAMP.hard),
  slide("rough", "Land and trees", 0, 2, CAMP.rough, "", {hint: "the long murmur afterwards"}),
  slide("open", "How far that carries", 50, 1500, CAMP.open, "m", {log: true, digits: 0}),
  slide("hills", "Hills", 0, 10, CAMP.hills, "", {digits: 0, hint: "these make it roll"}),
]};

const EAR = {name: "The ear", controls: [
  slide("drive", "Fullness", -20, 20, 0, "dB", {digits: 1, hint: "right: fuller and dirtier, left: cleaner and thinner"}),
  slide("tone", "Dark or bright", -4, 4, 0, "dB/oct", {digits: 1}),
]};

const rolling = part => Object.keys(MADE_OF).filter(name => MADE_OF[name].some(one => one.part === part)); // those that have one
const striking = part => Object.keys(STRUCK).filter(name => STRUCK[name].some(one => one.part === part));
const closeBy = part => Object.keys(CLOSE).filter(name => CLOSE[name].layers.some(one => one.part === part));
const popping = Object.keys(ROCKETS).filter(name => ROCKETS[name].pop);
const SIZE = slide("size", "Size", 0.3, 3, 1, "×", {log: true, hint: "larger: deeper and longer"});
const among = (label, list) => choose("of", label, Object.fromEntries(Object.keys(list).map(name => [name, name])), Object.keys(list)[0]);
const LENGTH = slide("seconds", "Length", 0, 6, 0, "s", {digits: 1, hint: "0: as long as it takes"});

export const KINDS = {
  gun: {name: "Gun", groups: [
    {name: "Cartridge", controls: [
      slide("bore", "Caliber", 4.5, 155, 7.62, "mm", {log: true}),
      slide("bullet", "Bullet", 1, 50000, 7.9, "g", {log: true, digits: 1, hint: "heavier: slower, and a harder kick"}),
      slide("powder", "Powder", 0.1, 12000, 1.65, "g", {log: true, hint: "more: louder, deeper and longer"}),
      slide("case", "Room for it", 0.3, 25000, 2.1, "cm³", {log: true, hint: "tight: more pressure"}),
    ]},
    {name: "Gun", controls: [
      slide("barrel", "Barrel", 60, 6500, 415, "mm", {log: true, digits: 0, hint: "short: more is left to go off in front of it"}),
      choose("action", "Action", {gas: "Gas", blowback: "Blowback", pistol: "Pistol", manual: "By hand", open: "Open tube"}, "gas"),
      slide("rpm", "Rounds a minute", 60, 1200, 610, "", {digits: 0, hint: "also how fast the bolt slams", when: {action: SELF_LOADING}}),
      turnOn("brake", "Muzzle brake", "turns the blast back at the firer"),
      slide("flash", "Muzzle flash", 0, 1, 0.8, "", {hint: "a softer second push, when the smoke burns"}),
      slide("silencer", "Silencer", 0, 40, 0, "dB", {digits: 0}),
      slide("hollow", "Hollow", 0, 1, 0, "", {hint: "rings like a bottle"}),
    ]},
    {name: "Where one hears it", controls: [
      choose("listener", "Who fires", {own: "Myself", other: "Somebody else", inside: "The vehicle I sit in"}, "own", "from inside: a thump, and the gun running back"),
      slide("distance", "How far away", 3, 5000, 18, "m", {log: true, digits: 0, when: THEIRS}),
      slide("angle", "Aimed past me by", 0, 180, 60, "°", {digits: 0, hint: "0: at me, 180: away from me", when: THEIRS}),
      LENGTH,
    ]},
    {name: "Mix", controls: [
      part("wave", "Bang", "the blast wave"),
      part("roar", "Roar", "the gas rushing out behind it"),
      part("fire", "Flash", "the smoke catching fire"),
      part("ring", "Barrel", "the pipe ringing"),
      part("crack", "Bullet", "its crack along the ground", MINE),
      part("thud", "Boom", "the air shoved aside, felt more than heard"),
      part("works", "Bolt", "metal, right under one's nose, and the crackle ahead of the shot", {listener: ["own", "inside"]}),
    ]},
    EAR,
    SURROUNDINGS,
  ]},
  explosion: {name: "Explosion", groups: [
    {name: "Charge", controls: [
      slide("tnt", "Explosive", 0.002, 50, 0.65, "kg TNT", {log: true, digits: 3}),
      slide("casing", "Splinters", 0, 2, 1, "×", {hint: "casing and earth, cracking away"}),
    ]},
    {name: "Where one hears it", controls: [
      slide("distance", "How far away", 3, 1000, 14, "m", {log: true, digits: 0}),
      LENGTH,
    ]},
    {name: "Mix", controls: [
      part("wave", "Bang", "the blast wave"),
      part("roar", "Rumble", "the fireball, rolling up"),
    ]},
    EAR,
    SURROUNDINGS,
  ]},
  distant: {name: "Distant explosion", groups: [
    {name: "What goes off", controls: [
      choose("of", "Kind", Object.fromEntries(Object.keys(MADE_OF).map(name => [name, name])), "Bomb"),
      slide("size", "Size", 0.3, 3, 1, "×", {log: true, hint: "larger: deeper and longer"}),
    ]},
    {name: "Where one hears it", controls: [
      slide("distance", "How far away", 300, 6000, 1000, "m", {log: true, digits: 0}),
      slide("seconds", "Length", 0, 12, 0, "s", {digits: 1, hint: "0: as long as it takes"}),
    ]},
    {name: "Mix", controls: [
      part("crack", "Crack", "what is left of its front"),
      part("boom", "Boom", "the blow"),
      part("roll", "Roll", "the land, long after it", {of: rolling("roll")}),
      part("fire", "Fire", "fuel that goes up", {of: rolling("fire")}),
      part("later", "And then", "what goes off after it", {of: rolling("later")}),
    ]},
    EAR,
  ]},
  blast: {name: "Explosion up close", groups: [
    {name: "What goes off", controls: [among("Kind", CLOSE), SIZE, slide("seconds", "Length", 0, 12, 0, "s", {digits: 1, hint: "0: as long as it takes"})]},
    {name: "Mix", controls: [
      part("crack", "Crack", "the wave itself"),
      part("tear", "Tear", "air that is torn", {of: closeBy("tear")}),
      part("body", "Body", "the charge", {of: closeBy("body")}),
      part("boom", "Boom", "its weight"),
      part("later", "And then", "the ground", {of: closeBy("later")}),
      part("roll", "Roll", "the land after it", {of: closeBy("roll")}),
    ]},
    EAR,
  ]},
  rocket: {name: "Rocket that is fired", groups: [
    {name: "Rocket", controls: [among("Kind", ROCKETS), SIZE]},
    {name: "Where one hears it", controls: [
      choose("listener", "Who fires", {near: "Somebody near", far: "Somebody far away", own: "Myself"}, "near", "myself: on the shoulder, or inside of what fires it"),
      LENGTH,
    ]},
    {name: "Mix", controls: [
      part("roar", "Roar", "the motor"),
      part("pop", "Thump", "what throws it out", {of: popping}),
      part("ground", "Ground", "the gas that beats on it"),
      part("land", "Land", "what hills send back", {listener: ["far"]}),
    ]},
    EAR,
  ]},
  carried: {name: "Motor, or a falling shell", groups: [
    {name: "What flies", controls: [among("Kind", CARRIED), SIZE]},
    EAR,
  ]},
  whistle: {name: "Whistle before it hits", groups: [
    {name: "What comes down", controls: [among("Kind", WHISTLES), SIZE]},
    {name: "Mix", controls: [
      part("whistle", "Whistle", "torn air, in a narrow band"),
      part("rush", "Rush", "the air around it"),
    ]},
    EAR,
  ]},
  strike: {name: "Shell that strikes", groups: [
    {name: "What it strikes", controls: [
      choose("of", "Target", Object.fromEntries(Object.keys(STRUCK).map(name => [name, name])), "Steel", "a shot of solid metal, no charge in it"),
      slide("size", "Size", 0.3, 3, 1, "×", {log: true, hint: "larger: deeper and longer"}),
      LENGTH,
    ]},
    {name: "Mix", controls: [
      part("crack", "Crack", "metal against it"),
      part("boom", "Blow", "its weight"),
      part("body", "Body", "what was struck"),
      part("later", "And then", "what gives way behind it", {of: striking("later")}),
      part("roll", "Roll", "the land after it", {of: striking("roll")}),
    ]},
    EAR,
  ]},
  slow: {name: "Slow bullet that goes past", groups: [
    {name: "What goes past", controls: [among("Kind", SLOW), SIZE]},
    EAR,
  ]},
  hinged: {name: "Door, gate, switch or radio key", groups: [
    {name: "What moves", controls: [
      choose("of", "What", Object.fromEntries(Object.keys(HINGED).map(name => [name, name])), "Door that closes"),
      slide("size", "Size", 0.3, 3, 1, "×", {log: true, hint: "larger: heavier, deeper and slower"}),
    ]},
    {name: "Mix", controls: [
      part("latch", "Latch", "the iron, or the button of a switch"),
      part("hinge", "Hinge", "what it does on its way", {of: Object.keys(HINGED).filter(name => name.includes("that"))}),
      part("blow", "Blow", "the leaf against its frame", {of: Object.keys(HINGED).filter(name => !name.startsWith("Switch"))}),
    ]},
    EAR,
  ]},
  collapse: {name: "Something that falls", groups: [
    {name: "What comes down", controls: [
      choose("of", "What", Object.fromEntries(Object.keys(FALLS).map(name => [name, name])), "Brick house"),
      slide("size", "Size", 0.3, 3, 1, "×", {log: true, hint: "larger: deeper and longer"}),
      slide("seconds", "Length", 0, 12, 0, "s", {digits: 1, hint: "0: as long as it takes"}),
    ]},
    {name: "Mix", controls: [
      part("cracks", "Cracks", "what breaks first"),
      part("slides", "Slide", "it gives way"),
      part("lands", "Weight", "walls and beams that land"),
      part("pieces", "Pieces", "bricks or boards"),
      part("crumbs", "Crumbs", "what runs down after it"),
    ]},
    EAR,
  ]},
  bullet: {name: "Passing bullet", groups: [
    {name: "Bullet", controls: [
      slide("bore", "Caliber", 4.5, 40, 7.62, "mm", {log: true}),
      slide("slender", "Length", 1.2, 6, 3.54, "calibers", {digits: 1}),
      slide("velocity", "Speed", 120, 1500, 700, "m/s", {digits: 0, hint: "only above 343 does it crack"}),
      slide("miss", "Misses me by", 0.3, 60, 1.2, "m", {log: true, digits: 1}),
    ]},
    {name: "Mix", controls: [
      part("wave", "Crack", "the shock wave itself"),
      part("crack", "Tear", "what the ground throws back"),
    ]},
    EAR,
  ]},
};

const nine = {bore: 9, bullet: 8, powder: 0.42, case: 0.8}, fortyFive = {bore: 11.4, bullet: 14.9, powder: 0.42, case: 1.55};
export const PRESETS = {
  gun: {
    "Assault rifle, 7.62×39": {bore: 7.62, bullet: 7.9, powder: 1.65, case: 2.1, barrel: 415, action: "gas", rpm: 610, flash: 0.8},
    "Assault rifle, short, 7.62×39": {bore: 7.62, bullet: 7.8, powder: 1.15, case: 1.5, barrel: 175, action: "gas", rpm: 700, flash: 1},
    "Carbine, 5.56×45": {bore: 5.56, bullet: 4, powder: 1.7, case: 1.8, barrel: 370, action: "gas", rpm: 650, flash: 0.35},
    "Battle rifle, 7.62×51, with a brake": {bore: 7.62, bullet: 9.5, powder: 3, case: 3.4, barrel: 400, action: "gas", rpm: 650, flash: 0.6, brake: true},
    "Marksman rifle, 7.62×51": {bore: 7.62, bullet: 9.8, powder: 3.1, case: 3.5, barrel: 620, action: "gas", rpm: 125, flash: 0.4},
    "Hunting rifle, .300 Magnum": {bore: 7.62, bullet: 11.7, powder: 4.7, case: 5.4, barrel: 660, action: "manual", flash: 0.4},
    "Heavy rifle, .50, with a brake": {bore: 12.7, bullet: 42, powder: 15, case: 17.5, barrel: 737, action: "gas", rpm: 125, flash: 0.6, brake: true},
    "Pistol, 9 mm": {...nine, barrel: 120, action: "pistol", rpm: 500, flash: 0.5},
    "Pistol, .45": {...fortyFive, barrel: 110, action: "pistol", rpm: 500, flash: 0.5},
    "Pistol, 5.7×28": {bore: 5.7, bullet: 2, powder: 0.42, case: 0.8, barrel: 122, action: "pistol", rpm: 500, flash: 0.9},
    "Heavy pistol, .44 Magnum": {bore: 10.9, bullet: 15.6, powder: 1.45, case: 2.2, barrel: 127, action: "pistol", rpm: 500, flash: 1},
    "Submachine gun, 9 mm": {bore: 9, bullet: 9.5, powder: 0.31, case: 0.75, barrel: 225, action: "blowback", rpm: 750, flash: 0.2},
    "Submachine gun, 9 mm, silenced": {bore: 9, bullet: 9.5, powder: 0.31, case: 0.75, barrel: 225, action: "blowback", rpm: 750, flash: 0, silencer: 28},
    "Submachine gun, .45": {...fortyFive, barrel: 203, action: "blowback", rpm: 750, flash: 0.2},
    "Submachine gun, 7.62×25": {bore: 7.62, bullet: 5.5, powder: 0.52, case: 0.95, barrel: 265, action: "blowback", rpm: 800, flash: 0.4},
    "Submachine gun, 5.7×28": {bore: 5.7, bullet: 2, powder: 0.44, case: 0.8, barrel: 230, action: "blowback", rpm: 680, flash: 0.5},
    "Shotgun, 12 gauge": {bore: 18.5, bullet: 32, powder: 1.9, case: 3, barrel: 508, action: "manual", flash: 0.7, hollow: 0.06},
    "Grenade launcher, 40 mm": {bore: 40, bullet: 230, powder: 0.33, case: 18, barrel: 300, action: "manual", flash: 0, hollow: 0.5},
    "Rocket launcher": {bore: 40, bullet: 2600, powder: 26, case: 120, barrel: 950, action: "open", flash: 0.9, hollow: 0.1},
    "Autocannon, 25 mm": {bore: 25, bullet: 185, powder: 92, case: 115, barrel: 2000, action: "gas", rpm: 200, flash: 0.7, brake: true},
    "Autocannon, 30 mm": {bore: 30, bullet: 390, powder: 150, case: 180, barrel: 2300, action: "gas", rpm: 600, flash: 0.8},
    "Tank gun, 120 mm": {bore: 120, bullet: 13500, powder: 5600, case: 9800, barrel: 5300, action: "manual", flash: 1},
    "Howitzer, 155 mm": {bore: 155, bullet: 43500, powder: 9000, case: 19000, barrel: 6000, action: "manual", flash: 1, brake: true},
  },
  explosion: {
    "Rocket": {tnt: 0.65, casing: 1, distance: 14},
    "Hand grenade": {tnt: 0.05, casing: 1.4, distance: 14},
    "Firecracker": {tnt: 0.002, casing: 0, distance: 4},
    "Artillery shell": {tnt: 7, casing: 1.8, distance: 60},
    "Big bomb, far off": {tnt: 50, casing: 0.6, distance: 700},
  },
  distant: Object.fromEntries(Object.keys(MADE_OF).map(name => [`${name}, far away`, {of: name}])),
  blast: Object.fromEntries(Object.keys(CLOSE).map(name => [`${name}, up close`, {of: name}])),
  rocket: Object.fromEntries(Object.keys(ROCKETS).map(name => [name, {of: name}])),
  carried: Object.fromEntries(Object.keys(CARRIED).map(name => [name, {of: name}])),
  whistle: Object.fromEntries(Object.keys(WHISTLES).map(name => [`${name}, coming down`, {of: name}])),
  strike: Object.fromEntries(Object.keys(STRUCK).map(name => [name, {of: name}])),
  slow: Object.fromEntries(Object.keys(SLOW).map(name => [`${name}, going past`, {of: name}])),
  hinged: Object.fromEntries(Object.keys(HINGED).map(name => [name, {of: name}])),
  collapse: Object.fromEntries(Object.keys(FALLS).map(name => [name, {of: name}])),
  bullet: {
    "Rifle, close": {bore: 7.62, slender: 3.5, velocity: 700, miss: 1.2},
    "Rifle, farther off": {bore: 7.62, slender: 3.5, velocity: 700, miss: 9},
    "Pistol, slower than sound": {bore: 9, slender: 1.7, velocity: 250, miss: 1},
    "Heavy machine gun": {bore: 12.7, slender: 4.5, velocity: 850, miss: 2},
  },
};

const CONTROLS = Object.fromEntries(Object.entries(KINDS).map(([kind, {groups}]) => [kind, groups.flatMap(group => group.controls)]));
export const controls = kind => CONTROLS[kind];

/** As exact as it is shown. */
export const tidy = (control, value) => control.type === "slide" ? Number(value.toFixed(control.digits)) : value;
const held = (control, value) => tidy(control, Math.min(Math.max(value, control.low), control.high));

/** What a preset sets, and the usual for everything else. */
export const untouched = (kind, from) =>
  ({kind, from, take: 1, ...Object.fromEntries(CONTROLS[kind].map(control => [control.key, control.start])), ...PRESETS[kind][from]});

/** Whatever was asked for, numbers as text or not, as settings that can be worked with: nothing missing, unknown or out
 *  of range. What makes no sense is as in the preset. */
export function heldTo(asked) {
  const kind = Object.hasOwn(KINDS, asked.kind) ? asked.kind : "gun";
  const from = Object.hasOwn(PRESETS[kind], asked.from) ? asked.from : Object.keys(PRESETS[kind])[0];
  const kept = untouched(kind, from), number = value => value === "" || value === null ? NaN : Number(value);
  for (const control of CONTROLS[kind]) {
    const {key, type} = control, value = asked[key];
    if (value === undefined) continue;
    if (type === "slide") {
      if (Number.isFinite(number(value))) kept[key] = held(control, number(value));
    } else if (type === "choose") {
      if (Object.hasOwn(control.options, value)) kept[key] = value;
    } else kept[key] = value === true || value === "true";
  }
  if (Number.isFinite(number(asked.take))) kept.take = Math.min(Math.max(Math.round(number(asked.take)), 1), 1e6);
  if (kind === "gun") kept.case = roomy(kept);
  return kept;
}

/** The powder has to fit in. */
export const roomy = ({case: room, powder}) => Math.max(room, Math.ceil(105 * powder - 1e-6) / 100);

export const changedFrom = (settings, base = untouched(settings.kind, settings.from)) =>
  CONTROLS[settings.kind].filter(control => tidy(control, settings[control.key]) !== tidy(control, base[control.key])).map(control => control.key);

/** Settings as the end of a link: only what differs from the preset. */
export function written(settings) {
  const {kind, from, take} = settings, all = new URLSearchParams({kind, from});
  for (const key of changedFrom(settings)) all.set(key, settings[key]);
  if (take !== 1) all.set("take", take);
  return all.toString();
}
export const readFrom = text => heldTo(Object.fromEntries(new URLSearchParams(text.replace(/^.*#/, ""))));

const between = (low, high) => low + Math.random() * (high - low);
const roughly = (low, high) => low * (high / low) ** Math.random();
const oneOf = list => list[Math.floor(Math.random() * list.length)];

/** Something nobody asked for, but that could be. */
export function surprise(settings) {
  const now = {...settings, take: 1 + Math.floor(Math.random() * 1000)};
  if (now.kind === "gun") {
    now.bore = roughly(4.5, 20);
    now.bullet = 0.018 * now.bore ** 3 * between(0.6, 1.5);
    now.powder = now.bullet * roughly(0.04, 0.42);
    Object.assign(now, {
      case: now.powder * between(1.1, 1.7), barrel: roughly(90, 900), action: oneOf(["gas", "gas", "blowback", "pistol", "manual"]),
      rpm: between(400, 1000), brake: Math.random() < 0.3, flash: Math.random(), silencer: Math.random() < 0.2 ? between(12, 35) : 0,
      hollow: Math.random() < 0.15 ? Math.random() * 0.6 : 0,
    });
  } else if (now.kind === "explosion") {
    Object.assign(now, {tnt: roughly(0.01, 30), casing: between(0, 2), distance: roughly(5, 300)});
  } else if (now.kind === "blast") {
    Object.assign(now, {of: oneOf(Object.keys(CLOSE)), size: roughly(0.5, 2)});
  } else if (now.kind === "rocket") {
    Object.assign(now, {of: oneOf(Object.keys(ROCKETS)), size: roughly(0.5, 2), listener: oneOf(["near", "far", "own"])});
  } else if (now.kind === "carried") {
    Object.assign(now, {of: oneOf(Object.keys(CARRIED)), size: roughly(0.5, 2)});
  } else if (now.kind === "whistle") {
    Object.assign(now, {of: oneOf(Object.keys(WHISTLES)), size: roughly(0.5, 2)});
  } else if (now.kind === "strike") {
    Object.assign(now, {of: oneOf(Object.keys(STRUCK)), size: roughly(0.5, 2)});
  } else if (now.kind === "collapse") {
    Object.assign(now, {of: oneOf(Object.keys(FALLS)), size: roughly(0.5, 2)});
  } else if (now.kind === "distant") {
    Object.assign(now, {of: oneOf(Object.keys(MADE_OF)), size: roughly(0.5, 2), distance: roughly(300, 4000)});
  } else {
    Object.assign(now, {bore: roughly(4.5, 20), slender: between(1.5, 5), velocity: between(200, 1200), miss: roughly(0.4, 25)});
  }
  if (now.kind === "gun" || now.kind === "explosion") Object.assign(now, oneOf(Object.values(PLACES)));
  return heldTo(now);
}
