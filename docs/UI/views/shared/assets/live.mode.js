// Mock only: makes the Live mode mocks (views.md 4.5 and its states) work, so they can be tried.
// Each page draws its view with the reference values; this script reads the current item and the
// setlist time from it, and plays through a sample setlist of its own. It goes last in the body:
//   <script src="../shared/assets/live.mode.js"></script>             stopped, as drawn
//   <script src="../shared/assets/live.mode.js" data-play></script>   playing from the start, count-in first
// What it does (UI-SPEC §6):
// - Play starts the item, after its count-in if it has one: what is left of it shows in place of
//   Beat, in yellow, and Pause is off until it ends (UI-SPEC §3). Bar, Beat and the times stand
//   still meanwhile.
// - Pause holds the item. Stop takes it back to bar 1 and 00:00; the setlist time keeps
//   adding up. Stop setlist goes back to the first item, everything at 1 and 00:00.
// - Previous and Next move through the setlist. While playing, the move waits for the next bar,
//   its key ringed in blue until then (4.5.1), and the new item starts with its count-in, if it
//   has one. During a count-in the move is at once; paused or stopped, the new item waits at its
//   start.
// - An item's Stop after moves on to the next item at the end of its bar, with no countdown
//   shown; on the last item it stops.
// - A pattern item shows the mini-grid in place of the lights (4.5.3).
(() => {
  const autoplay = document.currentScript.hasAttribute("data-play");
  // The sample setlist: a count-in in bars or beats, a Stop after in bars or seconds.
  const setlist = [
    { name: "Waltz practice", bpm: 120, beats: 3, stopAfter: { bars: 96 } },
    { name: "Slow blues", bpm: 74, beats: 4, muted: "3", countIn: { bars: 2 }, stopAfter: { bars: 12 } },
    { name: "Funk groove", bpm: 96, beats: 4, clicks: 4, rowA: "1 11", rowB: "5 13", rowC: "3 7 10 15", countIn: { beats: 4 } },
    { name: "50 bpm, 4 beats per bar", bpm: 50, beats: 4 },
    { name: "Encore", bpm: 140, beats: 2, countIn: { bars: 1 }, stopAfter: { seconds: 60 } },
  ];

  // Pause holds the lights on the beat where they are.
  document.head.insertAdjacentHTML("beforeend", `<style data-mock="live-mode">[data-paused] #mdzia{animation-play-state:paused !important}</style>`);

  const screen = document.getElementById("bmiyk");
  const now = document.querySelector("mt-now-playing");
  const bars = document.getElementById("bars");
  const times = document.getElementById("times");
  const transport = document.querySelector("mt-live-transport");
  const lights = document.querySelector("mt-beat-lights") ?? document.createElement("mt-beat-lights");
  const grid = document.querySelector("mt-mini-grid") ?? document.createElement("mt-mini-grid");
  let display = document.querySelector("mt-beat-lights, mt-mini-grid");

  let index = Number(now.getAttribute("position")) - 1;
  let state = "stopped";        // stopped, countin, playing or paused
  let fresh = true;             // the item has not started: Play starts it, count-in first
  let t = 0;                    // ms of the count-in played
  let song = 0;                 // ms of the item played
  let total = Number(times.getAttribute("setlist-elapsed")) * 1000;   // ms played since the last stop
  let jump = null;              // the item a move waits for, at the next bar
  let last = 0;

  const set = (el, name, value) => { if (el.getAttribute(name) !== String(value)) el.setAttribute(name, value); };
  const item = () => setlist[index];
  const beatMs = it => 60000 / it.bpm;
  const barMs = it => beatMs(it) * it.beats;
  const countInMs = it => it.countIn ? beatMs(it) * (it.countIn.bars ? it.countIn.bars * it.beats : it.countIn.beats) : 0;
  // Where the item's Stop after ends it: after its bars, or at the end of the bar in which its
  // time is reached.
  const endMs = it => it.stopAfter?.bars ? it.stopAfter.bars * barMs(it)
    : it.stopAfter?.seconds ? Math.ceil(it.stopAfter.seconds * 1000 / barMs(it)) * barMs(it) : Infinity;
  // The lights draw again from beat 1, so they start with the item.
  const restartLights = () => { if (display === lights) lights.setAttribute("playing", ""); };

  // Shows the current item at its start: its name, and the lights or the mini-grid.
  const load = () => {
    const it = item();
    set(now, "position", index + 1);
    set(now, "name", it.name);
    set(now, "bpm", it.bpm);
    set(now, "beats-per-bar", it.beats);
    const shown = it.clicks ? grid : lights;
    if (shown !== display) { display.replaceWith(shown); display = shown; }
    if (it.clicks) {
      for (const [name, value] of [["beats-per-bar", it.beats], ["clicks-per-beat", it.clicks], ["row-a", it.rowA], ["row-b", it.rowB], ["row-c", it.rowC]]) set(grid, name, value);
    } else {
      lights.removeAttribute("playing");
      set(lights, "bpm", it.bpm);
      set(lights, "muted", it.muted ?? "");
      set(lights, "beats-per-bar", it.beats);
    }
    transport.toggleAttribute("first", index === 0);
    transport.toggleAttribute("last", index === setlist.length - 1);
    t = 0;
    song = 0;
    fresh = true;
  };

  // Starts the current item, `over` ms ago: from its count-in, if it has one.
  const start = (over = 0) => {
    fresh = false;
    t = over;
    song = 0;
    state = countInMs(item()) > 0 ? "countin" : "playing";
    if (state === "playing") song = over;
    restartLights();
  };

  // Moves to another item while playing, or during a count-in.
  const go = (to, over = 0) => {
    index = to;
    jump = null;
    transport.removeAttribute("queued");
    load();
    start(over);
  };

  // Shows what has been played: the count-in or the counters, the times, the playhead, the keys.
  const draw = () => {
    const it = item();
    if (state === "countin") {
      const i = Math.floor(t / beatMs(it));
      set(bars, "count-in", it.countIn.bars ? `${it.countIn.bars - Math.floor(i / it.beats)}.${it.beats - i % it.beats}` : it.countIn.beats - i);
    } else bars.removeAttribute("count-in");
    const beats = Math.floor(song / beatMs(it));
    set(bars, "bar", Math.floor(beats / it.beats) + 1);
    set(bars, "beat", beats % it.beats + 1);
    set(times, "elapsed", Math.floor(song / 1000));
    set(times, "setlist-elapsed", Math.floor(total / 1000));
    if (it.clicks && (state === "playing" || state === "paused" && !fresh)) {
      set(grid, "playhead", Math.floor(song / (beatMs(it) / it.clicks)) % (it.beats * it.clicks) + 1);
    } else grid.removeAttribute("playhead");
    transport.toggleAttribute("playing", state === "countin" || state === "playing");
    transport.toggleAttribute("count-in", state === "countin");
    screen.toggleAttribute("data-paused", state === "paused");
  };

  // Counts what was played up to `at`, and moves on when a bar ends with a move waiting or the
  // item's Stop after reached.
  const advance = at => {
    const dt = Math.max(0, at - last);
    last = at;
    const it = item();
    if (state === "countin") {
      t += dt;
      if (t >= countInMs(it)) {
        song = t - countInMs(it);
        state = "playing";
        restartLights();
      }
    } else if (state === "playing") {
      const bar = Math.floor(song / barMs(it));
      song += dt;
      total += dt;
      if (Math.floor(song / barMs(it)) > bar) {
        const over = song - (bar + 1) * barMs(it);
        if (jump !== null) go(jump, over);
        else if ((bar + 1) * barMs(it) >= endMs(it)) {
          if (index + 1 < setlist.length) go(index + 1, over);
          else return stop("end");
        }
      }
    }
    draw();
  };

  const tick = at => {
    if (state !== "countin" && state !== "playing") return;
    advance(at);
    requestAnimationFrame(tick);
  };
  const run = () => {
    last = performance.now();
    requestAnimationFrame(tick);
  };

  const playPause = () => {
    if (state === "countin") return;
    if (state === "playing") {
      advance(performance.now());
      state = "paused";
      draw();
      return;
    }
    if (state === "paused" && !fresh) state = "playing";
    else start();
    draw();
    run();
  };

  // Stops. "item" (Stop): the current item back to its start; the setlist time keeps what was
  // played, as it adds up. "setlist" (Stop setlist): back to the first item, the setlist time to 00:00.
  // "end": the last item's Stop after, which stays on it with the setlist time at 00:00.
  const stop = how => {
    if (how === "item" && (state === "countin" || state === "playing")) advance(performance.now());
    if (how !== "item") total = 0;
    if (how === "setlist") index = 0;
    state = "stopped";
    jump = null;
    transport.removeAttribute("queued");
    load();
    draw();
  };

  const step = by => {
    const to = (jump ?? index) + by;
    if (to < 0 || to >= setlist.length) return;
    if (state === "playing") {
      jump = to === index ? null : to;
      if (jump === null) transport.removeAttribute("queued");
      else transport.setAttribute("queued", to < index ? "previous" : "next");
      return;
    }
    if (state === "countin") go(to);
    else {
      index = to;
      jump = null;
      transport.removeAttribute("queued");
      load();
    }
    draw();
  };

  transport.addEventListener("click", e => {
    const key = e.target.closest("[data-key]")?.dataset.key;
    if (key === "play" || key === "pause") playPause();
    else if (key === "stop") stop("item");
    else if (key === "stop-setlist") stop("setlist");
    else if (key === "previous") step(-1);
    else if (key === "next") step(1);
  });

  load();
  if (autoplay) {
    start();
    run();
  }
  draw();
})();
