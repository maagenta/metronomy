# ADR-0011 — No paid tier, no ads, no billing

- **Status:** Accepted
- **Date:** 2026-10-13
- **Platform:** Common
- **Replaces:** the proposed `0011-free-pro-split.md`, which left three options open

## Context

The original app we are modelling splits at a clear line: the metronome, all four modes, the
tempo trainer, the timer and the sound options are free; presets, songs, setlists, live mode
and export are Pro. Its free build carries ads. (Songs and the drum mode are out of scope for
this app; they are listed here only because they are part of the original's split.)

Three options were on the table: mirror that split, ship everything free, or keep everything
free and sell ad removal.

## Decision

**Everything is free. No billing, no in-app purchases, no ads, no paywalled features.**
The project is open source ([ADR-0013](0013-open-source-and-licensing.md)).

There is no `Entitlements` interface, no billing dependency, no ad SDK, no consent flow, and
no code anywhere that branches on what a user has paid for. The abstraction proposed in the
earlier draft is not needed: an abstraction over a decision that has been made is just
unused code.

## Consequences

**Removed from scope outright**

- `MN-1`–`MN-4` (ads, IAP, entitlement restore, gating) are deleted from REQUIREMENTS.md.
- A billing library, any ad SDK, and the advertising-consent flow are never added as
  dependencies.
- No "Pro" build variant, no feature flags for tier, no upsell screens, no locked rows.
- Entitlement bugs (lost purchase records, store mismatches, licence confusion) are unreachable by construction.

**Gained**

- Presets, setlists and live mode move from "Pro, P1" to simply "P1". They are the
  features a regularly-playing musician actually needs, and the reason to use this over the
  stock metronome in a tuner app.
- No proprietary dependencies, so the whole app builds from free software (`DI-4`).
- An ad-free app that is left running on a music stand for an hour is a materially better
  product than the thing it clones. This was the decisive argument against the ads-only
  option.

**Obligations**

- `DI-1` and `DI-3` are P0 requirements, not aspirations: no ads, no trackers, no analytics,
  no network requests. A contributor adding a telemetry library is a defect.
- Sustainability is by contribution, not revenue. The documentation set exists partly for
  that reason — see [ADR-0013](0013-open-source-and-licensing.md).

## Alternatives considered

| Option | Rejected because |
|---|---|
| Mirror a free/Pro split | Proven commercially, but this is not a commercial project; a paywall on an open-source app that anyone can build from source is theatre |
| Everything free, pay to remove ads | Ads in an app that runs for an hour on a music stand are actively hostile, and an ad SDK is a tracker by another name |
| Donations / "buy me a coffee" | Not rejected — it simply needs no architecture. Taken up on 2026-12-09 as a Donate row in Menu › General (views.md 5.1) that opens forge.coko.uk/donate in the browser: a link, with nothing gated, counted or reminded. Removed from the iPhone app on 2026-12-25: the App Store restricts links to outside payments |
