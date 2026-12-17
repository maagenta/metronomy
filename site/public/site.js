// Where each version lives. Empty: the page says "Coming soon". Filled in: it becomes a button.
const LINKS = {
  web: "https://web.metronomy.app",
  android: "",
  ios: "",
};

for (const slot of document.querySelectorAll("[data-link]")) {
  const url = LINKS[slot.dataset.link];
  if (!url) continue;
  const a = document.createElement("a");
  a.className = "button";
  a.href = url;
  a.textContent = slot.dataset.label;
  slot.replaceWith(a);
}

// The link at the top opens the web app; until it has an address, it goes to the downloads.
if (LINKS.web) document.querySelector("[data-web]").href = LINKS.web;

const $ = id => document.getElementById(id);

// ---- Sound: the app's Woodblock, at the pitches its set uses (E6, A5 and E5; ADR-0068) ----

const RATE = { accent: 2 ** (7 / 12), beat: 1, sub: 2 ** (-5 / 12) };
const LEVEL = { accent: 1, beat: .8, sub: .5 };
let ctx, loading;

function sound() {
  ctx ??= new AudioContext();
  // Inside the click, so that the browser lets it sound.
  const awake = ctx.resume();
  loading ??= fetch("audio/woodblock.wav")
    .then(r => { if (!r.ok) throw new Error(`woodblock.wav: ${r.status}`); return r.arrayBuffer(); })
    .then(b => ctx.decodeAudioData(b))
    .catch(e => { loading = undefined; throw e; });
  return Promise.all([loading, awake]).then(([buffer]) => buffer);
}

// ---- One player for both demos. Clicks are scheduled on the audio clock, a little ahead; what is
// seen follows when each one is heard. ----

const AHEAD = .12;
let now = null; // what plays: { buffer, source, index, next, shown, timer }

function schedule() {
  const p = now;
  while (p && p.next < ctx.currentTime + AHEAD) {
    const step = p.index % p.source.length();
    for (const kind of p.source.sounds(step)) {
      const node = new AudioBufferSourceNode(ctx, { buffer: p.buffer, playbackRate: RATE[kind] });
      const gain = new GainNode(ctx, { gain: LEVEL[kind] });
      node.connect(gain).connect(ctx.destination);
      node.start(p.next);
      p.nodes.add(node);
      node.onended = () => p.nodes.delete(node);
    }
    p.shown.push({ step, time: p.next });
    p.next += p.source.seconds();
    p.index = step + 1;
  }
}

function draw() {
  if (!now) return;
  const heard = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
  let due;
  while (now.shown.length && now.shown[0].time <= heard) due = now.shown.shift();
  if (due) now.source.show(due.step);
  requestAnimationFrame(draw);
}

let asked = 0;
async function play(source) {
  stop();
  const mine = ++asked;
  source.state(true);
  let buffer;
  try { buffer = await sound(); } catch (e) { console.error(e); source.state(false); return; }
  if (mine !== asked) { if (now?.source !== source) source.state(false); return; }
  now = { source, buffer, index: 0, next: ctx.currentTime + .06, shown: [], nodes: new Set() };
  now.timer = setInterval(schedule, 25);
  schedule();
  requestAnimationFrame(draw);
}

function stop() {
  asked++;
  if (!now) return;
  clearInterval(now.timer);
  for (const node of now.nodes) node.stop();
  now.source.show(-1);
  now.source.state(false);
  now = null;
}

const playing = source => now?.source === source;
// A hidden page has its timers slowed down, and the beat would break.
document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });

function playState(button, name) {
  return on => {
    button.classList.toggle("playing", on);
    button.setAttribute("aria-label", on ? "Stop" : name);
  };
}

// ---- The metronome ----

const MARKS = [[20, "Larghissimo"], [40, "Grave"], [60, "Largo"], [66, "Larghetto"], [76, "Adagio"], [108, "Andante"], [120, "Moderato"], [156, "Allegro"], [176, "Vivace"], [200, "Presto"], [Infinity, "Prestissimo"]];
const MIN = 30, MAX = 300, MAX_BEATS = 8;
const NEXT = { accent: "normal", normal: "mute", mute: "accent" };
const SAID = { accent: "accented", normal: "normal", mute: "muted" };
const clamp = n => Math.min(MAX, Math.max(MIN, n));

let bpm = 120;
const beats = ["accent", "normal", "normal", "normal"];

const metronome = {
  length: () => beats.length,
  seconds: () => 60 / bpm,
  sounds: i => beats[i] === "mute" ? [] : [beats[i] === "accent" ? "accent" : "beat"],
  show: i => [...$("lights").children].forEach((l, n) => l.classList.toggle("on", n === i)),
  state: playState($("play"), "Play"),
};

function setTempo(value) {
  bpm = clamp(Math.round(value));
  $("bpm").textContent = bpm;
  $("slider").value = bpm;
  $("slider").style.setProperty("--at", `${(bpm - MIN) / (MAX - MIN) * 100}%`);
  $("marking").textContent = MARKS.find(([below]) => bpm < below)[1];
}

function paintLight(light, i) {
  light.dataset.state = beats[i];
  light.setAttribute("aria-label", `Beat ${i + 1}: ${SAID[beats[i]]}`);
}

function setBeats() {
  const box = $("lights");
  while (box.children.length > beats.length) box.lastChild.remove();
  while (box.children.length < beats.length) {
    const light = document.createElement("button");
    light.className = "light";
    light.append(document.createElement("i"));
    const i = box.children.length;
    light.addEventListener("click", () => { beats[i] = NEXT[beats[i]]; paintLight(light, i); });
    box.append(light);
  }
  [...box.children].forEach(paintLight);
  $("count").textContent = beats.length;
  $("fewer").disabled = beats.length === 1;
  $("more").disabled = beats.length === MAX_BEATS;
}

$("play").addEventListener("click", () => $("play").classList.contains("playing") ? stopFor(metronome) : play(metronome));
$("slider").addEventListener("input", e => setTempo(+e.target.value));
for (const b of document.querySelectorAll("[data-step]")) b.addEventListener("click", () => setTempo(bpm + +b.dataset.step));
$("fewer").addEventListener("click", () => { beats.pop(); setBeats(); });
$("more").addEventListener("click", () => { beats.push("normal"); setBeats(); });

// Tap tempo: the last five taps, starting over after two seconds without one.
let taps = [];
$("tap").addEventListener("click", e => {
  if (taps.length && e.timeStamp - taps.at(-1) > 2000) taps = [];
  taps = [...taps, e.timeStamp].slice(-5);
  if (taps.length > 1) setTempo(60000 * (taps.length - 1) / (taps.at(-1) - taps[0]));
});

function stopFor(source) {
  stop();
  source.state(false);
}

// ---- The pattern grid: a bar of four beats ----

const KINDS = ["accent", "beat", "sub"];
const NAMES = { accent: "Accent", beat: "Beat", sub: "Subdivision" };
const PATTERNS = {
  sixteenths: ["x...............", "....x...x...x...", ".xxx.xxx.xxx.xxx"],
  shuffle: ["x...........", "...x..x..x..", "..x..x..x..x"],
  poly: ["x...x...x...", "x..x..x..x..", "............"],
};
let rows = [], gridBpm = 90;
const cursor = document.createElement("div");
cursor.className = "cursor";
cursor.hidden = true;

const grid = {
  length: () => rows[0].length,
  seconds: () => 60 / gridBpm * 4 / rows[0].length,
  sounds: i => KINDS.filter((_, r) => rows[r][i]),
  show: i => { cursor.hidden = i < 0; cursor.style.setProperty("--k", i + 1); },
  state: playState($("gridplay"), "Play the pattern"),
};

function loadPattern(name) {
  rows = PATTERNS[name].map(row => [...row].map(c => c === "x"));
  const n = rows[0].length, box = $("cells");
  box.style.setProperty("--n", n);
  box.replaceChildren(cursor);
  cursor.hidden = true;
  rows.forEach((row, r) => row.forEach((on, k) => {
    const cell = document.createElement("button");
    cell.className = k % (n / 4) ? "cell" : "cell head";
    cell.style.cssText = `--r:${r + 1};--k:${k + 1};--c:var(--${KINDS[r]})`;
    cell.dataset.r = r;
    cell.dataset.k = k;
    cell.tabIndex = r || k ? -1 : 0;
    cell.setAttribute("aria-label", `${NAMES[KINDS[r]]}, ${k + 1} of ${n}`);
    cell.setAttribute("aria-pressed", on);
    box.append(cell);
  }));
  for (const b of $("choices").children) b.setAttribute("aria-pressed", b.dataset.pattern === name);
}

$("cells").addEventListener("click", e => {
  const cell = e.target.closest(".cell");
  if (!cell) return;
  const { r, k } = cell.dataset;
  rows[r][k] = !rows[r][k];
  cell.setAttribute("aria-pressed", rows[r][k]);
});
$("cells").addEventListener("focusin", e => {
  for (const c of $("cells").querySelectorAll(".cell")) c.tabIndex = c === e.target ? 0 : -1;
});
$("cells").addEventListener("keydown", e => {
  const move = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
  const cell = e.target.closest(".cell");
  if (!move || !cell) return;
  e.preventDefault();
  $("cells").querySelector(`[data-r="${+cell.dataset.r + move[0]}"][data-k="${+cell.dataset.k + move[1]}"]`)?.focus();
});
$("choices").addEventListener("click", e => {
  const name = e.target.dataset.pattern;
  if (!name) return;
  const again = playing(grid);
  if (again) stop();
  loadPattern(name);
  if (again) play(grid);
});
$("gridplay").addEventListener("click", () => $("gridplay").classList.contains("playing") ? stopFor(grid) : play(grid));
for (const b of document.querySelectorAll("[data-gridstep]")) b.addEventListener("click", () => {
  gridBpm = clamp(gridBpm + +b.dataset.gridstep);
  $("gridbpm").textContent = gridBpm;
});

setTempo(bpm);
setBeats();
loadPattern("poly");
