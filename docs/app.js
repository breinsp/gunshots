import {KINDS, PLACES, PRESETS, SELF_LOADING, LAND, changedFrom, controls, heldTo, readFrom, roomy, surprise, tidy, untouched, written} from "./engine/settings.js";
import {fileName, pieces, wav} from "./engine/make.js";
import {RATE} from "./engine/sound.js";

const $ = id => document.getElementById(id);
const settings = Object.fromEntries(Object.keys(KINDS).map(kind => [kind, heldTo({kind})]));
let kind = "gun";
let current, kept, shown;      // {label, settings, buffer, sides, picture, facts}

// --- Settings ---

const visible = control => !control.when || Object.entries(control.when).every(([key, fits]) => fits.includes(settings[kind][key]));

function place({low, high, log}, value) { // where on its slider, 0 to 1000
  return 1000 * (log ? Math.log(value / low) / Math.log(high / low) : (value - low) / (high - low));
}
function valueAt(control, place) {
  const {low, high, log} = control, part = place / 1000;
  return tidy(control, log ? low * (high / low) ** part : low + (high - low) * part);
}

function element(tag, properties = {}, ...inside) {
  const made = Object.assign(document.createElement(tag), properties);
  made.append(...inside);
  return made;
}

let bring = [];                // functions that bring each control up to date with the settings
function build() {
  bring = [];
  $("kinds").replaceChildren(...Object.entries(KINDS).map(([key, {name}]) => {
    const tab = element("button", {textContent: name, onclick: () => { kind = key; build(); changed(false); $("kinds").querySelector("[aria-pressed=true]").focus(); }});
    tab.setAttribute("aria-pressed", key === kind);
    return tab;
  }));
  $("from").replaceChildren(...Object.keys(PRESETS[kind]).map(name => element("option", {textContent: name, value: name})));
  $("groups").replaceChildren(...KINDS[kind].groups.map(group => {
    const box = element("details", {className: "card", open: true}, element("summary", {textContent: group.name}));
    if (group.places) box.append(places());
    box.append(...group.controls.map(row));
    return box;
  }));
  $("burst").hidden = kind === "explosion" || kind === "distant";
  refresh();
}

function places() {
  return element("div", {className: "row chips"}, ...Object.entries(PLACES).map(([name, land]) => {
    const button = element("button", {textContent: name, onclick: () => { Object.assign(settings[kind], land); changed(); }});
    bring.push(() => button.setAttribute("aria-pressed", LAND.every(key => settings[kind][key] === land[key])));
    return button;
  }));
}

function row(control) {
  const id = "control-" + control.key;
  const set = to => {
    settings[kind][control.key] = to;
    let told = "";
    if (kind === "gun" && settings.gun.case < roomy(settings.gun)) {
      settings.gun.case = roomy(settings.gun);
      told = `That much powder needs more room: ${settings.gun.case} cm³ now.`;
    }
    changed(undefined, told);
  };
  const name = element("label", {className: "name", htmlFor: id}, element("b", {textContent: control.label}));
  if (control.hint) name.append(element("small", {textContent: control.hint}));
  const line = element("div", {className: "control"}, name);
  name.title = "Double-click to undo the change";
  name.ondblclick = () => set(untouched(kind, settings[kind].from)[control.key]);
  let show;
  if (control.type === "slide") {
    const slider = element("input", {type: "range", id, min: 0, max: 1000, step: 1});
    const number = element("input", {type: "number", className: "number", step: "any"});
    number.setAttribute("aria-label", control.unit ? `${control.label}, in ${control.unit}` : control.label);
    slider.oninput = () => set(valueAt(control, Number(slider.value)));
    slider.onkeydown = event => { // a hundredth of the way, but never less than can be seen
      const way = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1}[event.key];
      if (!way) return;
      event.preventDefault();
      const now = settings[kind][control.key];
      let to = valueAt(control, Math.min(Math.max(place(control, now) + 10 * way, 0), 1000));
      if ((to - now) * way <= 0) to = tidy(control, now + way * 10 ** -control.digits);
      set(Math.min(Math.max(to, control.low), control.high));
    };
    number.onchange = () => {
      const typed = number.valueAsNumber;
      if (Number.isFinite(typed)) set(tidy(control, Math.min(Math.max(typed, control.low), control.high)));
      else refresh();
    };
    line.append(slider, number, element("span", {className: "unit", textContent: control.unit}));
    show = now => {
      slider.value = place(control, now);
      slider.setAttribute("aria-valuetext", `${now} ${control.unit}`);
      if (document.activeElement !== number || number.valueAsNumber !== now) number.value = now;
    };
  } else if (control.type === "choose") {
    const choice = element("select", {id, className: "wide", onchange: () => set(choice.value)},
      ...Object.entries(control.options).map(([key, label]) => element("option", {value: key, textContent: label})));
    line.append(choice);
    show = now => choice.value = now;
  } else {
    const box = element("input", {type: "checkbox", id, onchange: () => set(box.checked)});
    line.append(box);
    show = now => box.checked = now;
  }
  bring.push(changes => {
    line.hidden = !visible(control);
    line.classList.toggle("changed", changes.includes(control.key));
    show(settings[kind][control.key]);
  });
  return line;
}

function refresh() {
  const changes = changedFrom(settings[kind]);
  bring.forEach(show => show(changes));
  $("from").value = settings[kind].from;
  $("reset").disabled = !changes.length;
  $("burst").disabled = kind === "gun" && !SELF_LOADING.includes(settings.gun.action);
}

let soon, playSoon = false;
function changed(play = $("auto").checked, told = "") {
  refresh();
  clearTimeout(soon);
  playSoon = play;
  soon = setTimeout(() => make(playSoon, told), 140);
}

function take(what, play) { // settings from somewhere else: a link, or the kept sound
  kind = what.kind;
  settings[kind] = {...what};
  build();
  changed(play);
}

// --- Making sounds ---

// Two at a time: an ear each.
const waiting = new Map();
let asked = 0;
const crew = [0, 1].map(() => {
  const worker = new Worker(new URL("worker.js", import.meta.url), {type: "module"});
  worker.onmessage = ({data: {id, result, wrong}}) => {
    const {done, failed} = waiting.get(id);
    waiting.delete(id);
    if (wrong) failed(new Error(wrong));
    else done(result);
  };
  worker.onerror = event => {
    event.preventDefault();
    for (const {failed} of waiting.values()) failed(new Error("This browser could not start working. A newer one can."));
    waiting.clear();
  };
  return worker;
});
const ask = (worker, what, transfer = []) => new Promise((done, failed) => {
  waiting.set(++asked, {done, failed});
  worker.postMessage({id: asked, ...what}, transfer);
});

const lately = new Map();      // the last few, by their link
async function worked(want) {
  const key = written(want);
  let made = lately.get(key);
  if (!made) {
    const sides = await Promise.all(pieces(want).map((piece, i) => ask(crew[i], {want, piece})));
    made = await ask(crew[0], {want, worked: sides}, sides.map(side => side.buffer));
  }
  lately.delete(key);
  lately.set(key, made);
  if (lately.size > 12) lately.delete(lately.keys().next().value);
  return made;
}

function bufferOf(sides) {
  const buffer = new AudioBuffer({length: sides[0].length, numberOfChannels: sides.length, sampleRate: RATE});
  sides.forEach((side, i) => buffer.copyToChannel(side, i));
  return buffer;
}

// One at a time, and of all that was asked for meanwhile only the last.
let busy = false, next = null, job = null;
const letMeListen = () => { // what is still being made must not talk over what was asked for now
  playSoon = false;
  for (const one of [job, next]) if (one) one.play = false;
};
async function make(play, told = "") {
  next = {play, told, settings: heldTo(settings[kind])};
  if (busy) return;
  busy = true;
  $("plots").classList.add("old");
  while (next) {
    job = next;
    next = null;
    say(job.told || "Working it out …");
    remember(job.settings);
    try {
      const made = await worked(job.settings);
      if (next) continue;
      const {from} = job.settings;
      current = {...made, settings: job.settings, label: changedFrom(job.settings).length ? `${from}, changed` : from, buffer: bufferOf(made.sides)};
      $("play").disabled = false;
      say(job.told);
      show(current);
      if (job.play) playNow(current);
    } catch (wrong) {
      if (!next) say(wrong.message, true);
    }
  }
  busy = false;
  job = null;
  $("plots").classList.remove("old");
}

function remember(what) { // in the address, so that it is there again, and can be passed on
  try { history.replaceState(null, "", "#" + written(what)); } catch { /* too often: the next one will do */ }
}

function say(what, bad = false) {
  $("status").textContent = what;
  $("status").classList.toggle("bad", bad);
}

// --- Playing them ---

let context, master, playing = [], began = null;
function audio() {
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.connect(context.destination);
    setVolume();
  }
  return context;
}
const setVolume = () => { if (master) master.gain.value = ($("volume").value / 100) ** 2; };

function sound(buffer, when, loud = 1, rate = 1) {
  const source = new AudioBufferSourceNode(context, {buffer, playbackRate: rate}), gain = new GainNode(context, {gain: loud}), one = {source, gain};
  source.connect(gain).connect(master);
  source.start(when);
  playing.push(one);
  source.onended = () => playing = playing.filter(other => other !== one);
}

function hush() {
  for (const {source, gain} of playing) {
    gain.gain.setTargetAtTime(0, context.currentTime, 0.006);
    source.stop(context.currentTime + 0.05);
  }
  began = null;
}

function playNow(what) {
  if (!what) return;
  audio().resume();
  hush();
  show(what);
  const when = context.currentTime + 0.02;
  sound(what.buffer, when);
  began = {when, lasts: what.buffer.duration};
  requestAnimationFrame(follow);
}

let firing = null;
function fire(atLeast) {
  if (!current || firing) return;
  audio().resume();
  hush();
  show(current);
  const {buffer, settings: {rpm = 660}} = current, pause = 60 / rpm;
  let when = context.currentTime + 0.03, rounds = 0;
  const load = () => {
    while (when < context.currentTime + 0.15 && (firing.held || rounds < atLeast)) {
      sound(buffer, when, 0.7, 1 + 0.03 * (Math.random() - 0.5)); // no two shots are quite alike
      when += pause;
      rounds++;
    }
    if (!firing.held && rounds >= atLeast) {
      clearInterval(firing.timer);
      firing = null;
    }
  };
  firing = {held: true, timer: setInterval(load, 40)};
  load();
}
const release = () => { if (firing) firing.held = false; };

// --- Showing them ---

const paint = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const RAMP = ["#1f1f1f", "#3b2a12", "#644415", "#92611c", "#c08129", "#e8a33d", "#f3c57c", "#fde8c6"]; // from the card, which is silence
const LEFT = 48, BELOW = 20;

function canvas(id) {
  const plot = $(id), {width, height} = plot.getBoundingClientRect(), scale = devicePixelRatio || 1;
  plot.width = Math.round(width * scale);
  plot.height = Math.round(height * scale);
  const draw = plot.getContext("2d");
  draw.scale(scale, scale);
  draw.font = "12px system-ui, 'Segoe UI', sans-serif";
  return {draw, width, height};
}

const COLORS = (() => {
  const stops = RAMP.map(hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)));
  return Array.from({length: 256}, (_, level) => {
    const at = level / 255 * (stops.length - 1), under = Math.min(Math.floor(at), stops.length - 2);
    return stops[under].map((low, i) => Math.round(low + (stops[under + 1][i] - low) * (at - under)));
  });
})();

function show(what) {
  shown = what;
  $("shown").textContent = what.label;
  $("facts").replaceChildren(...what.facts.map(([name, amount, unit]) => element("div", {},
    element("dt", {textContent: name}), element("dd", {textContent: amount + " "}, element("small", {textContent: unit})))));
  $("scale").textContent = `Brighter is louder, over ${-what.picture.floor} dB`;
  drawWave(what);
  drawPitches(what);
  read(null);
}

function drawWave({sides: [samples]}) {
  const {draw, width, height} = canvas("wave"), across = width - LEFT, middle = height / 2;
  draw.fillStyle = paint("--line");
  draw.fillRect(LEFT, middle, across, 1);
  draw.fillStyle = paint("--amber");
  for (let x = 0; x < across; x++) {
    let low = 0, high = 0;
    const end = Math.floor((x + 1) / across * samples.length);
    for (let i = Math.floor(x / across * samples.length); i < end; i++) {
      if (samples[i] < low) low = samples[i];
      if (samples[i] > high) high = samples[i];
    }
    draw.fillRect(LEFT + x, middle - high * (middle - 2), 1, Math.max((high - low) * (middle - 2), 1));
  }
}

function drawPitches({buffer, picture}) {
  const {draw, width, height} = canvas("pitches");
  const {columns, rows, cells, low, high} = picture, across = width - LEFT, up = height - BELOW;
  const image = new ImageData(columns, rows);
  for (let column = 0; column < columns; column++)
    for (let row = 0; row < rows; row++)
      image.data.set([...COLORS[cells[column * rows + row]], 255], 4 * ((rows - 1 - row) * columns + column));
  const small = element("canvas", {width: columns, height: rows});
  small.getContext("2d").putImageData(image, 0, 0);
  draw.drawImage(small, LEFT, 0, across, up);

  draw.fillStyle = paint("--soft");
  draw.textAlign = "right";
  draw.textBaseline = "middle";
  for (const [pitch, name] of [[100, "100 Hz"], [1000, "1 kHz"], [10000, "10 kHz"]])
    draw.fillText(name, LEFT - 6, up * (1 - Math.log(pitch / low) / Math.log(high / low)));
  draw.textAlign = "center";
  const every = [0.05, 0.1, 0.2, 0.5, 1].find(step => buffer.duration / step <= across / 48) ?? 2;
  for (let n = 0; n * every < buffer.duration; n++) {
    const x = LEFT + n * every / buffer.duration * across;
    if (x < width - 14) draw.fillText(`${Number((n * every).toFixed(2))} s`, Math.max(x, LEFT + 10), height - 7);
  }
}

let readingAt = null;
function read(part, pitchPart = null) { // `part`: 0 to 1 along the time
  readingAt = part;
  const hair = $("hair");
  hair.style.display = part === null || !shown ? "none" : "block";
  if (part === null || !shown) return void ($("read").textContent = "");
  const {buffer, picture, sides: [samples]} = shown, across = $("plots").clientWidth - LEFT;
  hair.style.left = `${LEFT + part * across}px`;
  const from = Math.floor(part * samples.length), piece = samples.subarray(from, from + 441);
  const loud = Math.max(20 * Math.log10(Math.sqrt(piece.reduce((sum, one) => sum + one * one, 0) / Math.max(piece.length, 1)) + 1e-9), -99);
  let told = `${(part * buffer.duration).toFixed(2)} s · ${loud.toFixed(0)} dB`;
  if (pitchPart !== null) {
    const column = Math.min(Math.floor(part * picture.columns), picture.columns - 1), row = Math.min(Math.floor(pitchPart * picture.rows), picture.rows - 1);
    const pitch = picture.low * (picture.high / picture.low) ** pitchPart, level = picture.cells[column * picture.rows + row];
    told += ` · ${pitch < 1000 ? pitch.toFixed(0) + " Hz" : (pitch / 1000).toFixed(1) + " kHz"} at ${level ? ((1 - level / 255) * picture.floor).toFixed(0) : "under " + picture.floor} dB`;
  }
  $("read").textContent = told;
}

$("plots").onpointermove = event => {
  const box = $("plots").getBoundingClientRect(), pitches = $("pitches").getBoundingClientRect();
  const part = (event.clientX - box.left - LEFT) / (box.width - LEFT), up = 1 - (event.clientY - pitches.top) / (pitches.height - BELOW);
  if (part < 0 || part >= 1) read(null);
  else read(part, up >= 0 && up < 1 ? up : null);
};
$("plots").onpointerleave = $("plots").onblur = () => read(null);
$("plots").onkeydown = event => {
  const step = {ArrowLeft: -0.01, ArrowRight: 0.01}[event.key];
  if (!step) return;
  event.preventDefault();
  read(Math.min(Math.max((readingAt ?? 0) + step, 0), 0.999));
};

function follow() {
  const line = $("now"), part = began && (context.currentTime - began.when) / began.lasts;
  if (!began || part >= 1) return void (line.style.display = "none");
  line.style.display = "block";
  line.style.left = `${LEFT + Math.max(part, 0) * ($("plots").clientWidth - LEFT)}px`;
  requestAnimationFrame(follow);
}

// --- Buttons ---

$("play").onclick = () => playNow(current);
$("burst").onpointerdown = event => { $("burst").setPointerCapture(event.pointerId); fire(3); };
$("burst").onpointerup = $("burst").onpointercancel = release;
$("burst").onkeydown = event => { if (["Enter", " "].includes(event.key)) { event.preventDefault(); if (!event.repeat) fire(3); } };
$("burst").onkeyup = $("burst").onblur = release;
$("take").onclick = () => { settings[kind].take++; changed(true); };
$("from").onchange = () => {
  // Where one stands, and in what, stays as it is.
  const before = settings[kind], stays = kind === "gun" ? ["listener", "distance", "angle", ...LAND] : kind === "explosion" ? LAND : [];
  settings[kind] = untouched(kind, $("from").value);
  for (const key of stays) settings[kind][key] = before[key];
  changed();
};
$("reset").onclick = () => { settings[kind] = untouched(kind, settings[kind].from); changed(); };
$("surprise").onclick = () => { settings[kind] = surprise(settings[kind]); changed(true); };
$("volume").oninput = () => {
  setVolume();
  try { localStorage.setItem("gunshot-lab-volume", $("volume").value); } catch { /* then not */ }
};

$("keep").onclick = () => {
  if (!current) return;
  kept = {...current, label: `Kept: ${current.label}`};
  $("kept").disabled = $("back").disabled = false;
  say("Kept. Change something, then listen to one and the other.");
};
$("kept").onclick = () => { letMeListen(); playNow(kept); };
$("back").onclick = () => take(kept.settings, true);

$("download").onclick = () => {
  if (!current) return;
  const name = fileName(current.settings, changedFrom(current.settings).length > 0);
  const link = element("a", {href: URL.createObjectURL(new Blob([wav(current.sides)], {type: "audio/wav"})), download: name});
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  say(`Downloaded as ${name}`);
};
$("link").onclick = async () => {
  const {href} = new URL("#" + written(heldTo(settings[kind])), location.href);
  try {
    await navigator.clipboard.writeText(href);
    say("Copied. The link opens exactly this sound.");
  } catch {
    say("Your browser did not allow copying. The address of this page is the link.");
  }
};

addEventListener("keydown", event => {
  if (event.key !== " " || event.repeat || event.target.closest?.("button, select, summary, a, .number, [type=checkbox]")) return;
  event.preventDefault();
  playNow(current);
});
addEventListener("hashchange", () => { if (location.hash.length > 1) take(readFrom(location.hash), false); });
new ResizeObserver(() => { if (shown) { drawWave(shown); drawPitches(shown); } }).observe($("plots"));

// --- Start ---

let volume = null;
try { volume = localStorage.getItem("gunshot-lab-volume"); } catch { /* then as usual */ }
$("volume").value = volume ?? 45;
take(location.hash.length > 1 ? readFrom(location.hash) : settings.gun, false);
