# ADR-0013 — Open source, licensing, and asset provenance

- **Status:** Accepted, except the specific licence (see §Decision)
- **Date:** 2026-10-13

## Context

The project is open source with no monetisation ([ADR-0011](0011-no-paid-tier.md)). That is
not only a business decision — it constrains dependencies, assets, naming and process, and
some of those constraints are expensive to discover late.

It also raises a question worth answering plainly, since this app is a clone: **what may
legitimately be copied?**

## Decision

### 1. Licence

**Apache-2.0** for the whole repository, as the working default.

It is permissive, carries an explicit patent grant that MIT lacks, and is what the Android
ecosystem is already licensed under (AndroidX, the Kotlin standard library), so there is no
compatibility question with anything we will depend on.

This is the one item here that is cheap to change now and expensive later: before the first
outside contribution it is a one-file edit; afterwards it needs every contributor's
agreement. Two alternatives, if the default is not wanted:

- **GPL-3.0** — prevents anyone shipping a closed, ad-supported fork on Play. The strongest
  argument for it is precisely the thing ADR-0011 is about. F-Droid-friendly.
- **Apache-2.0 for `:core:engine`, GPL-3.0 for the app** — the engine is genuinely reusable
  on its own (a pure-Kotlin, drift-free metronome engine is a decent library in its own
  right), while the app itself stays copyleft. More administrative work; a real option.

### 2. What may be copied from the original — and what may not

A feature set is not copyrightable. A clean-room implementation written from publicly
published documentation is legitimate, and that is exactly what this documentation set is:
every requirement traces to the public user guide, the public changelogs, the export guide, a
blog article and the store listing. No decompilation, no copied source.

Not to be used, under any circumstances:

| Never | Why |
|---|---|
| Their source code, in any form | Copyright |
| Their sound samples, drum kits, icon or artwork | Copyright |
| Their screenshots or store copy | Copyright |
| "Metronome Beats", "Stonekick", or a confusingly similar name or icon | Trademark |
| Their `.mbeats` file format, reverse-engineered from binaries | Clean-room boundary (DATA-FORMAT.md §4.8) |

Practical note on our own name: **"Metronomy" is also a well-known British band.** It is fine
as a working repository name, but check it before any public store listing — a name collision
with an active music act is a predictable and avoidable problem for a *music* app.

### 3. Dependencies

No proprietary dependencies, no trackers, no analytics, no ad SDKs, no attribution libraries.
This is `DI-3`/`DI-4`, and it is what keeps F-Droid distribution open. Crash reporting, if it
is ever wanted, is opt-in and self-hosted.

A dependency is added only if it is open source, licence-compatible, and actually load-bearing.
Each one is justified in the PR that adds it.

### 4. Asset provenance — the release blocker

Every bundled sound and image must be self-made, CC0, or under a licence compatible with the
project licence, and its origin recorded in `ASSETS.md` with source, licence and author. No
file lands in the repository without that row.

This is `DI-5` and it is the main thing standing between the project and a public release:

- **Clicks need no assets.** They are synthesised — an enveloped oscillator with pitch and
  length as parameters, which is exactly what the custom-sounds feature needs anyway
  (ENGINE.md §5). Zero files, zero licensing risk, infinitely tweakable.
- **With the drum machine out of scope, that may be the whole story.** The only remaining
  candidates for bundled samples are the timbres in `SN-1` — wood block, cowbell, hi-hat,
  djembe. If synthesised versions are good enough, the project ships with **no audio assets
  at all** and this blocker disappears.
- Anything that does get bundled is self-recorded or CC0, with a row in `ASSETS.md`. "Free to
  download" is not a licence.

### 5. Repository hygiene

`LICENSE`, `README` (what it is, how to build, how to contribute), `CONTRIBUTING` (the
engine's invariants are not negotiable — see the checklist at ENGINE.md §12), a code of
conduct, and CI that runs L0/L1 tests plus the allocation test on every push (TESTING.md §8).

## Consequences

- A contributor adding a telemetry library, an ad SDK or an unlicensed sample is a defect to
  be caught in review, not a judgement call.
- The test suite is the main defence against drive-by regressions in a codebase with no
  full-time owner. That it runs in milliseconds on the JVM with no device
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
| Source-available, not open source | Contradicts ADR-0011 and blocks F-Droid |
