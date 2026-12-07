# ADR-0015 — Polyrhythm button in the Pattern tab's action row

- **Status:** Accepted
- **Date:** 2026-11-03
- **Platform:** Common
- **Amends:** [ADR-0014](0014-bottom-bar-navigation.md), points 6 and 8. UI-SPEC.md §12 item 3
  loses its placement question.

## Context

ADR-0014 opens the polyrhythm generator (`MO-4`) from the advanced view only, but does not say
where its button goes. It also fixes the action row as Save, Reset and Volume in both modes. The
design guide had no place for the button, so UI-SPEC.md §12 left it open.

The generator replaces the advanced pattern, so it belongs to the Pattern tab. It is also an
occasional action, not something used during play.

## Decision

1. In the Pattern tab, the action row has four buttons: **Save · Reset · Polyrhythm · Volume**.
2. The Metronome tab keeps three: Save · Reset · Volume.
3. Polyrhythm opens the polyrhythm generator sheet (UI-SPEC.md §4.2).

## Consequences

- The action row is no longer identical in the two modes. Save, Reset and Volume keep their
  places from left to right; Polyrhythm is inserted before Volume.
- The button is always visible in the Pattern tab, one tap away, like Reset.
- Collapsing the controls in the Pattern tab (views.md 2.1) hides the action row, and the
  Polyrhythm button with it.
- Whether the maximized rhythm editor also shows the button is still open (views.md, N8).
  *Settled on 2026-11-26 (views.md N8, UI-SPEC §4.1): it does not; Polyrhythm stays in the
  Pattern tab's action row, one tap away.*

## Alternatives considered

| Option | Rejected because |
|---|---|
| A corner of the maximized rhythm editor, mirroring Mixer | Hidden until the grid is maximized; the generator is hard to find. |
| An icon beside the mini-grid | One more difference between the two tabs' upper half, and a small target near the grid's own taps. |
| Both the mini-grid and the editor | Two entry points for one action. |
