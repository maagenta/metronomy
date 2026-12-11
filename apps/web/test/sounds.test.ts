// The base pitch of each sound and the range of its slider (ADR-0061), run with `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";
import { A5_HZ, C4_HZ, defaultPrefs, type Prefs } from "../src/shared/model.js";
import { baseOf, BUILT_IN_SOUNDS, importedBase, NO_CLEAR_PITCH, playRole, SCALE_MAX_HZ, SCALE_MIN_HZ, soundSpec } from "../src/shared/sounds.js";

const prefs = (extra: Partial<Prefs> = {}): Prefs => ({ ...defaultPrefs(), ...extra });

test("a drum's base is its pitch as recorded, from pitches.json", () => {
  const kick = BUILT_IN_SOUNDS.find(s => s.id === "drums.808_kick_2");
  const hat = BUILT_IN_SOUNDS.find(s => s.id === "drums.808_closed_hat");
  assert.ok(kick && hat);
  assert.ok(Math.abs(kick.base_hz - 51.78) < 0.01);
  assert.ok(Math.abs(hat.base_hz - 6678.32) < 0.01);
});

test("a metronome sound is based on A5, as recorded", () => {
  const knock = BUILT_IN_SOUNDS.find(s => s.id === "metronome.knock");
  assert.equal(knock?.base_hz, A5_HZ);
});

test("Woodblock is the default, and a built-in set plays E6, A5 and E5 (ADR-0068)", () => {
  const p = prefs();
  assert.equal(p.sound_set, "woodblock");
  const spec = soundSpec(p);
  assert.equal(spec.beat.sound, "metronome.woodblock");
  assert.equal(spec.beat.hz, spec.beat.base, "the beat plays as recorded");
  assert.ok(Math.abs(spec.accent.hz / spec.beat.hz - 2 ** (7 / 12)) < 1e-4, "the accent a fifth up");
  assert.ok(Math.abs(spec.beat.hz / spec.subdivision.hz - 2 ** (5 / 12)) < 1e-4, "the subdivision a fourth down");
});

test("a role plays within its playable range, and at its base it is as recorded", () => {
  const p = prefs();
  const at = playRole(p, { sound: "drums.808_kick_2", hz: 51.78, length_ms: 0 });
  assert.equal(at.hz, at.base);
  const high = playRole(p, { sound: "drums.808_kick_2", hz: 5000, length_ms: 0 });
  assert.ok(Math.abs(high.hz - 51.78 * 8) < 0.01, "clamped to the top of the range");
  const low = playRole(p, { sound: "drums.808_kick_2", hz: 1, length_ms: 0 });
  assert.ok(Math.abs(low.hz - SCALE_MIN_HZ) < 1e-3, "clamped to C1, the bottom of the scale");
});

test("the pitch never leaves the scale, C1 to C9", () => {
  const top = playRole(prefs(), { sound: "drums.tambourine", hz: 50000, length_ms: 0 });
  assert.ok(top.hz <= SCALE_MAX_HZ && top.hz > 8000, "a high sound stops at C9");
});

test("a hi-hat above C7 keeps its own pitch as its default", () => {
  const hat = playRole(prefs(), { sound: "drums.808_closed_hat", hz: 6678.32, length_ms: 0 });
  assert.equal(hat.hz, hat.base);
});

test("an imported sound takes its detected pitch, or C4 when it has none", () => {
  assert.equal(importedBase(440, 0.01), 440);
  assert.equal(importedBase(0, 0.01), C4_HZ);
  assert.equal(importedBase(4000, NO_CLEAR_PITCH), C4_HZ);
});

test("a My sound's base comes from its entry, else C4", () => {
  const p = prefs({ my_sounds: [{ id: "a", name: "A", length_ms: 100, base_hz: 220 }] });
  assert.equal(baseOf(p, "user.a"), 220);
  assert.equal(baseOf(p, "user.missing"), C4_HZ);
});
