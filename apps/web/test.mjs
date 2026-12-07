// Runs the tests of test/: esbuild turns them into JavaScript for Node's own test runner.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "dist-test");
fs.rmSync(out, { recursive: true, force: true });
const entries = fs.readdirSync(path.join(here, "test")).filter(f => f.endsWith(".test.ts")).map(f => path.join(here, "test", f));
await esbuild.build({ entryPoints: entries, outdir: out, bundle: true, platform: "node", format: "esm", outExtension: { ".js": ".mjs" }, logLevel: "warning" });
execFileSync(process.execPath, ["--test", ...fs.readdirSync(out).map(f => path.join(out, f))], { stdio: "inherit" });
