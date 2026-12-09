// Builds the web app into dist/ (ADR-0046 item 4):
//   1. tickwave and the C functions of apps/shared/tickwave-c/ to WebAssembly, with Emscripten:
//      tickwave.wasm (the engine and tickwave_ogg, for the AudioWorklet and the Worker) and
//      tickwave_sync.wasm (tickwave_sync alone, for the page; ADR-0045). Both from one build, so
//      they read a mark's bytes the same way.
//   2. The four pieces with esbuild, one entry each: the page, the Worker, the AudioWorklet and the
//      service worker.
//   3. What is served as it is: public/, SQLite's wasm, and the built-in sounds from
//      tickwave/sounds/ (metronome/ and drums/ only; ADR-0046 item 5).
// Types are checked apart, with `npm run check` (tsc --noEmit).
//
//   node build.mjs              everything
//   node build.mjs --skip-wasm  keeps the .wasm already in dist/ (no Emscripten needed)
//   node build.mjs --dev        no minifying

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const dist = path.join(here, "dist");
const tickwave = path.join(root, "tickwave");
const bridge = path.join(root, "apps/shared/tickwave-c");
const args = new Set(process.argv.slice(2));
const dev = args.has("--dev");

fs.mkdirSync(dist, { recursive: true });

// ---- 1. WebAssembly ----

const ENGINE_EXPORTS = [
  "tw_alloc", "tw_free", "tw_create", "tw_destroy", "tw_set_tempo", "tw_set_tempo_percent",
  "tw_set_pattern", "tw_set_count_in", "tw_set_timer", "tw_set_mute", "tw_set_tempo_at",
  "tw_cancel_tempo_at", "tw_set_master_volume", "tw_set_mixer_fader", "tw_start_preset",
  "tw_cancel_pending", "tw_play", "tw_pause", "tw_resume", "tw_stop", "tw_is_running",
  "tw_is_paused", "tw_is_previewing", "tw_get_tempo", "tw_get_mute_seed", "tw_render",
  "tw_mark_size", "tw_marks", "tw_sample_create", "tw_sample_decode", "tw_sample_release",
  "tw_sample_length", "tw_sample_rate", "tw_sample_data", "tw_set_sound", "tw_set_sound_saved",
  "tw_save_prepared", "tw_preview", "tw_preview_set", "tw_sample_set_base", "tw_sample_base",
  "tw_sample_detect",
];
const SYNC_EXPORTS = ["tws_mark_size", "tws_position", "tws_mark_info", "malloc", "free"];

function emscripten(tool) {
  const fromEnv = process.env.EMSDK && path.join(process.env.EMSDK, "upstream/emscripten", tool);
  const local = path.join(root, "emsdk/upstream/emscripten", tool);
  for (const p of [fromEnv, local]) if (p && fs.existsSync(p)) return p;
  return tool; // on the PATH, after `source emsdk_env.sh`
}

function buildWasm() {
  const env = { ...process.env };
  // A read-only Emscripten cache (an emsdk installed by another user) still has every system
  // library prebuilt: use it as it is.
  const cache = path.join(root, "emsdk/upstream/emscripten/cache");
  if (!env.EM_CACHE && fs.existsSync(cache)) {
    try { fs.accessSync(cache, fs.constants.W_OK); } catch { env.EM_FROZEN_CACHE = "1"; }
  }
  const emcc = emscripten("emcc"), emxx = emscripten("em++");
  const obj = path.join(dist, ".stb_vorbis.o");
  const src = f => path.join(tickwave, "src", f);
  const common = ["-std=c++20", "-O2", `-I${path.join(tickwave, "include")}`, `-I${bridge}`];
  console.log("wasm: stb_vorbis");
  execFileSync(emcc, ["-O2", "-w", "-c", path.join(tickwave, "third_party/stb_vorbis/stb_vorbis.c"), "-o", obj], { env, stdio: "inherit" });
  console.log("wasm: tickwave.wasm");
  execFileSync(emxx, [
    ...common, "-fwasm-exceptions",
    "-isystem", path.join(tickwave, "third_party/signalsmith"),
    "-isystem", path.join(tickwave, "third_party/stb_vorbis"),
    ...["Metronome.cpp", "ClickLibrary.cpp", "Pattern.cpp", "SoundSet.cpp", "Resample.cpp", "FitLength.cpp", "PitchShift.cpp", "PitchDetect.cpp", "OggDecoder.cpp"].map(src),
    path.join(bridge, "tickwave_c.cpp"), obj,
    "-sSTANDALONE_WASM", "--no-entry", "-sALLOW_MEMORY_GROWTH=1",
    `-sEXPORTED_FUNCTIONS=${ENGINE_EXPORTS.map(f => "_" + f).join(",")}`,
    "-o", path.join(dist, "tickwave.wasm"),
  ], { env, stdio: "inherit" });
  console.log("wasm: tickwave_sync.wasm");
  execFileSync(emxx, [
    ...common, "-fno-exceptions", src("Sync.cpp"), path.join(bridge, "tickwave_sync_c.cpp"),
    "-sSTANDALONE_WASM", "--no-entry",
    `-sEXPORTED_FUNCTIONS=${SYNC_EXPORTS.map(f => "_" + f).join(",")}`,
    "-o", path.join(dist, "tickwave_sync.wasm"),
  ], { env, stdio: "inherit" });
  fs.rmSync(obj, { force: true });
}

const haveWasm = ["tickwave.wasm", "tickwave_sync.wasm"].every(f => fs.existsSync(path.join(dist, f)));
if (!args.has("--skip-wasm") || !haveWasm) buildWasm();

// ---- 3. What is served as it is ----

function copyDir(from, to, filter = () => true) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name), b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b, filter);
    else if (filter(entry.name)) fs.copyFileSync(a, b);
  }
}
copyDir(path.join(here, "public"), dist, name => name !== ".gitkeep" && name !== ".DS_Store");
fs.copyFileSync(path.join(here, "vendor/sqlite/sqlite3.wasm"), path.join(dist, "sqlite3.wasm"));
for (const group of ["metronome", "drums"]) {
  copyDir(path.join(tickwave, "sounds", group), path.join(dist, "sounds", group), name => name.endsWith(".ogg"));
}

// ---- 2. The four pieces ----

const lit = p => path.join(here, "vendor/lit", p);
const common = {
  bundle: true,
  minify: !dev,
  sourcemap: true,
  target: ["chrome108", "firefox111", "safari16.4"],
  legalComments: "linked",
  logLevel: "warning",
  alias: {
    "lit": lit("lit/index.js"),
    "lit/decorators.js": lit("lit/decorators.js"),
    "lit/directives": lit("lit/directives"),
    "lit-html": lit("lit-html/lit-html.js"),
    "lit-element/lit-element.js": lit("lit-element/lit-element.js"),
    "lit-element": lit("lit-element/index.js"),
    "@lit/reactive-element": lit("reactive-element/reactive-element.js"),
  },
};
const plugins = [{
  // The packages of Lit import each other by name and by a file inside them
  // ("lit-html/directive.js"): both go to the copies in vendor/lit/.
  name: "vendor-lit",
  setup(build) {
    build.onResolve({ filter: /^(lit|lit-html|lit-element|@lit\/reactive-element)\// }, a => {
      const [pkg, ...rest] = a.path.startsWith("@lit/") ? ["reactive-element", ...a.path.split("/").slice(2)] : a.path.split("/");
      return { path: lit(path.join(pkg, ...rest)) };
    });
  },
}];

await Promise.all([
  esbuild.build({ ...common, plugins, entryPoints: [path.join(here, "src/page/main.ts")], outfile: path.join(dist, "app.js"), format: "esm" }),
  // SQLite's module names its other files with import.meta.url, which the Worker does not use:
  // it is given the wasm's path with locateFile.
  esbuild.build({ ...common, entryPoints: [path.join(here, "src/worker/worker.ts")], outfile: path.join(dist, "worker.js"), format: "iife", logOverride: { "empty-import-meta": "silent" } }),
  esbuild.build({ ...common, entryPoints: [path.join(here, "src/worklet/processor.ts")], outfile: path.join(dist, "worklet.js"), format: "esm" }),
]);

// The service worker keeps every file of the app, so it works offline once loaded (ADR-0040 item
// 7). Its list and its version are written into it, so a new build is a new cache.
const files = [];
(function walk(dir, rel = "") {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.name.startsWith(".")) continue;
    if (entry.isDirectory()) walk(path.join(dir, entry.name), r);
    else if (!r.endsWith(".map") && r !== "sw.js" && !r.endsWith(".LEGAL.txt")) files.push(r);
  }
})(dist);
const hash = createHash("sha256");
for (const f of files.sort()) hash.update(f).update(fs.readFileSync(path.join(dist, f)));
await esbuild.build({
  ...common,
  entryPoints: [path.join(here, "src/sw.ts")],
  outfile: path.join(dist, "sw.js"),
  format: "iife",
  define: { __FILES__: JSON.stringify(["./", ...files]), __VERSION__: JSON.stringify(hash.digest("hex").slice(0, 12)) },
});

console.log(`built dist/ (${files.length} files)`);
