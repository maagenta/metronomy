// The rules of the pattern and of a preset, run with `npm test` (node --test, after esbuild).

import assert from "node:assert/strict";
import { test } from "node:test";
import { A, B, C, cycleBeat, formatPattern, parsePattern, polyClicks, polyFits, polyrhythm, setBeats, setClicks, standardPattern } from "../src/shared/pattern.js";
import { Adjustments, freeName, validatePreset } from "../src/shared/validate.js";

test("the notation reads and writes back in its one form (DATA-FORMAT §2.1)", () => {
  for (const text of ["[a, b, b, b]", "[a, [b,c,c], b, b]", "[abc, abc, ab, ab, ac]", "[[a,s,c], [b,s,c]]"]) {
    assert.equal(formatPattern(parsePattern(text)), text);
  }
  assert.equal(formatPattern(parsePattern("[ A ,[ B , C ] ]")), "[a, [b,c]]");
  assert.equal(formatPattern(parsePattern("[ca, b]")), "[ac, b]");
});

test("a pattern is read whole or not at all", () => {
  for (const bad of ["", "[]", "[a, ]", "[aa]", "[as]", "[x]", "[a", "[a] b", `[${Array(17).fill("a").join(", ")}]`, `[[${Array(17).fill("a").join(",")}]]`]) {
    assert.throws(() => parsePattern(bad), bad);
  }
});

test("a beat light cycles accented → normal → muted → accented (ME-5)", () => {
  let p = standardPattern(4, 2);
  assert.equal(formatPattern(p), "[[a,c], [b,c], [b,c], [b,c]]");
  p = cycleBeat(p, 0);
  assert.equal(formatPattern(p), "[[b,c], [b,c], [b,c], [b,c]]");
  p = cycleBeat(p, 0);
  assert.equal(formatPattern(p), "[[s,s], [b,c], [b,c], [b,c]]");
  p = cycleBeat(p, 0);
  assert.equal(formatPattern(p), "[[a,c], [b,c], [b,c], [b,c]]");
});

test("beats per bar keeps the beats that remain; new beats come in normal", () => {
  const p = setBeats(cycleBeat(standardPattern(2), 1), 4);
  assert.equal(formatPattern(p), "[a, s, b, b]");
});

test("clicks per beat keeps the cells whose place still exists; new cells play C (ADR-0019)", () => {
  const p = parsePattern("[[a,s], b]");
  assert.equal(formatPattern(setClicks(p, 3, "Advanced")), "[[a,s,c], [b,c,c]]");
  assert.equal(formatPattern(setClicks(p, 1, "Advanced")), "[a, b]");
  assert.equal(formatPattern(setClicks(parsePattern("[s, b]"), 2, "Standard")), "[[s,s], [b,c]]");
});

test("the polyrhythm generator (DOMAIN §5.3)", () => {
  assert.equal(polyClicks(4, 3, 5), 15);
  assert.ok(polyFits(4, 3, 5));
  assert.ok(!polyFits(9, 7, 8));
  assert.ok(!polyFits(1, 5, 7));
  const p = polyrhythm(4, 3, null);
  assert.equal(p.length, 4);
  assert.equal(p[0].length, 3);
  const cells = p.flat();
  assert.deepEqual(cells.map((c, i) => (c & A ? i : -1)).filter(i => i >= 0), [0, 3, 6, 9]);
  assert.deepEqual(cells.map((c, i) => (c & B ? i : -1)).filter(i => i >= 0), [0, 4, 8]);
  assert.equal(cells.filter(c => c & C).length, 0);
});

test("an import clamps what is out of range and says how much (METRONOMY-FILE §6)", () => {
  const adj = new Adjustments();
  const p = validatePreset({ mode: "Standard", tempo: 950e6, pattern: "[a,b]", countIn: { enabled: true, unit: "Weeks", n: 120 }, mute: { randomBars: { percent: 23, increaseOverSeconds: 45 } } }, adj);
  assert.equal(p.tempo, 900e6);
  assert.equal(p.countIn.unit, "Bars");
  assert.equal(p.countIn.n, 99);
  assert.equal(p.mute.randomBars.percent, 25);
  assert.equal(p.mute.randomBars.increaseOverSeconds, 0);
  assert.equal(adj.count, 5);
  assert.throws(() => validatePreset({ pattern: "[x]" }, new Adjustments()));
});

test("a taken name gets the first free number (ADR-0034)", () => {
  assert.equal(freeName("Funk", ["funk", "Funk (2)"]), "Funk (3)");
  assert.equal(freeName("Funk (2)", ["Funk (2)"]), "Funk (3)");
  assert.equal(freeName("Waltz", ["Funk"]), "Waltz");
});
