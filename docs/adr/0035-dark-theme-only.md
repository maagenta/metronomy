# ADR-0035 — Dark theme only, with the app's own colours

- **Status:** Accepted; not implemented
- **Date:** 2026-11-26
- **Platform:** Common
- **Resolves:** views.md N9
- **Supersedes:** `VI-6` as written (light and dark themes, dynamic colour, following the system)
  and the *Theme* preference of PREFERENCES §3.

## Context

`VI-6` asked for light and dark themes, Material 3 dynamic colour, and a Theme preference with
System, Light and Dark. Every view is drawn dark, and no light version was ever drawn. The app is
read on stage and in rehearsal rooms, often in low light, and its colours carry meaning: orange,
yellow and green for the three sounds, blue for what can be touched, grey for what is off.

## Decision

1. **The app is dark only**, in this version and the next ones. There is no light theme.
2. **The Theme preference goes**, with its key `theme`. A stored value is ignored.
3. **No dynamic colour.** The app keeps its own palette: the wallpaper's colours would change the
   blue of the controls and could clash with the sound colours.
4. Android's own surfaces, such as the notification shade and the system dialogs, follow the
   system as always; only the app's screens are dark.

## Consequences

- One palette to design, test and keep readable; the sound colours are tuned once.
- Someone who prefers light screens has no choice. Accepted: the app is used mostly while playing,
  where a dark screen dazzles less.
- Documents changed with this ADR: REQUIREMENTS (`VI-6`, the decisions table), PREFERENCES (§3
  *Theme* removed, *Sound colours*), DATA-FORMAT §3, UI-SPEC §8, views.md (8.4, N9 and the
  conventions), the Preferences mocks 5.2 and 5.2.8 to 5.2.11, and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Keep the Theme preference, draw a few light reference views | A second palette to keep in step, for a use that is rare on stage |
| Keep light and dark, draw no light views | The light theme would be built without a design |
| Dynamic colour on the dark theme | Changes the blue of the controls with the wallpaper; the colours mean things here |
