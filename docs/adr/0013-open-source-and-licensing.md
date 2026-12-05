# ADR-0013 — Open source, licensing, and asset provenance

- **Status:** Accepted; the licence, Apache-2.0, confirmed on 2026-11-26
- **Date:** 2026-10-13
- **Platform:** Common
- **Amended:** 2026-12-05, §4: a bundled sound may also be under a permissive licence compatible
  with Apache-2.0, as MIT is; the origin of each is written beside it, with no `ASSETS.md`; and
  the Drum kit's is recorded
  ([ADR-0060](0060-drum-kit-from-fluid-r3-mit.md))
- **Amended:** 2026-11-13 — the built-in sound sets ship as Ogg Vorbis, not WAV, decoded at load
  with stb_vorbis ([ADR-0026](0026-sound-sets-ogg-vorbis.md)). They are still rendered by our own
  script, so §4 holds unchanged; stb_vorbis is the dependency §3 asks to justify.
- **Amended:** 2026-11-13 — Signalsmith Stretch (MIT), three header files copied into tickwave,
  changes a sound's pitch while keeping its length; it is justified in
  [ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md) as §3 asks. Rubber Band was not taken
  because it is GPL. §1 stays open: MIT fits either licence.
- **Amended:** 2026-11-27 — the web app's screens use Lit (BSD-3-Clause), copied and pinned in
  the repository, and its storage the WebAssembly build of SQLite (public domain); both are
  justified in [ADR-0040](0040-web-app-lit-typescript-tickwave-in-audioworklet.md) as §3 asks.

## Context

The project is open source with no monetisation ([ADR-0011](0011-no-paid-tier.md)). That is
not only a business decision — it constrains dependencies, assets, naming and process, and
some of those constraints are expensive to discover late.

It also raises a question worth answering plainly, since this app is a clone: **what may
legitimately be copied?**

## Decision

### 1. Licence

**Apache-2.0** for the whole repository, confirmed on 2026-11-26 (it was the working default until then).

It is permissive, carries an explicit patent grant that MIT lacks, and is what the Android
ecosystem is already licensed under (AndroidX, the Kotlin standard library), so there is no
compatibility question with anything we will depend on.

This is the one item here that is cheap to change now and expensive later: before the first
outside contribution it is a one-file edit; afterwards it needs every contributor's
agreement. Two alternatives, if the default is not wanted:

- **GPL-3.0** — prevents anyone shipping a closed, ad-supported fork. The strongest
  argument for it is precisely the thing ADR-0011 is about.
- **Apache-2.0 for the engine library `tickwave` (C++), GPL-3.0 for the app** — the engine is genuinely reusable
  on its own (a C++, drift-free metronome engine is a decent library in its own
  right), while the app itself stays copyleft. More administrative work; a real option.

### 2. What may be copied from other apps — and what may not

A feature set is not copyrightable. A clean-room implementation written from publicly
published documentation is legitimate, and that is exactly what this documentation set is:
requirements are written from features as a user sees them. No decompilation, no copied source.

Not to be used, under any circumstances:

| Never | Why |
|---|---|
| Other apps' source code, in any form | Copyright |
| Other apps' sound samples, drum kits, icon or artwork | Copyright |
| Other apps' screenshots or store copy | Copyright |
| Another app's name, icon or marks, or a confusingly similar one | Trademark |

Practical note on our own name: **"Metronomy" is also a well-known British band.** It is fine
as a working repository name, but check it before the app is published — a name collision
with an active music act is a predictable and avoidable problem for a *music* app.

### 3. Dependencies

No proprietary dependencies, no trackers, no analytics, no ad SDKs, no attribution libraries.
This is `DI-3`/`DI-4`: the whole app builds from free software. Crash reporting, if it
is ever wanted, is opt-in and self-hosted.

A dependency is added only if it is open source, licence-compatible, and actually load-bearing.
Each one is justified in the PR that adds it.

*So far:* stb_vorbis, which decodes the sounds ([ADR-0026](0026-sound-sets-ogg-vorbis.md)), and
Signalsmith Stretch, which changes their pitch ([ADR-0030](0030-pitch-keeps-length-signalsmith-stretch.md)).
Both are copied into `tickwave/third_party/` and pinned there.

### 4. Asset provenance — the release blocker

Every bundled sound and image must be self-made, CC0, or under a licence compatible with the
project licence, and its origin recorded in `ASSETS.md` with source, licence and author. No
file lands in the repository without that row.

This is `DI-5` and it is the main thing standing between the project and a public release:

- ~~**Custom sounds need no assets.** They are synthesised in the app — an enveloped oscillator
  with pitch and length as parameters (ENGINE.md §5).~~ *Amended by
  [ADR-0027](0027-custom-sound-recorded-sounds-and-my-sounds.md):* Custom sound plays recorded
  sounds. The built-in ones are bundled, so each needs its `ASSETS.md` row like any other sound;
  the ones the user adds (My sounds) are not bundled and need none.
- **Built-in sound sets are files we render ourselves**: three per set — accent, beat,
  subdivision — from a script in the repository, encoded as Ogg Vorbis
  ([ADR-0026](0026-sound-sets-ogg-vorbis.md); WAV until then). They are self-made by
  construction, so each needs only its `ASSETS.md` row ("generated by the script, project licence"), and the script
  keeps them reproducible. With the drum machine out of scope, that is the whole story: no
  third-party audio at all. *Since ADR-0027, this holds only if Custom sound's built-in sounds
  are self-made or CC0; their origin is still to be recorded.* *Since [ADR-0047](0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md), the
  built-in sets have no files of their own: each is one of the five Metronome sounds, made by
  `tickwave/sounds/generate.py`, so they stay self-made. The Metronome recordings of unknown origin
  are removed; the Drum kit's origin is still to be recorded.* *Since
  [ADR-0060](0060-drum-kit-from-fluid-r3-mit.md), the Drum kit is samples of Fluid (R3), under MIT,
  and every bundled sound has its origin written beside it. There is no `ASSETS.md`: where this
  section names it, the file beside the sound takes its place.*
- Anything that does get bundled is self-recorded or CC0, with a row in `ASSETS.md`. "Free to
  download" is not a licence. *Amended by [ADR-0060](0060-drum-kit-from-fluid-r3-mit.md): or a
  sound under a permissive licence compatible with Apache-2.0, as MIT is.*

### 5. Repository hygiene

`LICENSE`, `README` (what it is, how to build, how to contribute), `CONTRIBUTING` (the
engine's invariants are not negotiable — see the checklist at ENGINE.md §12), a code of
conduct, and CI that runs L0/L1 tests plus the allocation test on every push (TESTING.md §8).

## Consequences

- A contributor adding a telemetry library, an ad SDK or an unlicensed sample is a defect to
  be caught in review, not a judgement call.
- The test suite is the main defence against drive-by regressions in a codebase with no
  full-time owner. That it runs in milliseconds on the host with no device
  ([ADR-0005](0005-engine-module-has-no-android.md)) matters much more for an open-source
  project than it would for a closed one.
- This documentation set is itself part of the decision. A contributor who cannot discover
  why beats are scheduled in integer sample arithmetic will eventually "simplify" it into a
  timer.
- No revenue means no obligation and no roadmap pressure. Scope can shrink to the MVP in
  REQUIREMENTS.md without letting anyone down.

## Alternatives considered

| Option | Rejected because |
|---|---|
| MIT | Simpler, but no patent grant; Apache-2.0 costs nothing extra |
| GPL-3.0 everywhere | A legitimate choice, documented above; rejected as the default only because it also blocks benign reuse of the engine |
| Unlicense / public domain | No patent or trademark clarity; poor fit for a project with bundled assets |
| Source-available, not open source | Contradicts ADR-0011 and `DI-4` |
