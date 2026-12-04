# ADR-0056 — Accented and normal beat lights differ by colour alone

- **Status:** Accepted
- **Date:** 2026-12-04
- **Platform:** Common
- **Amends:** `NF-6`, for these two states of the beat lights only; adds a second known exception
  to [ADR-0052](0052-web-wcag-aa-zoom-to-200-middle-scrolls.md) item 1

## Context

`NF-6` asks for no colour-only state, and UI-SPEC §2.2 asked the beat lights to differ in shape:
filled, outlined or hollow. The views draw every light as a filled circle: orange when accented,
yellow when normal, grey with a muted icon when muted. A normal light drawn hollow, a `>` mark
on the accented one and a rounded square for it were considered.

## Decision

1. **Every beat light is a filled circle.** Accented and normal lights differ only in colour,
   the accent and beat colours (PREFERENCES *Sound colours*).
2. **A muted light keeps its icon**, so muted is told without colour.
3. **The screen reader still says the state** of each light, "Beat 1, accented"
   ([ADR-0053](0053-screen-readers-and-the-keyboard.md) item 4).
4. **The rest of `NF-6` does not change.**

## Consequences

- Someone who does not tell the two colours apart cannot see which beats are accented, only hear
  them. Orange and yellow contrast about 1.8:1 with each other.
- Accent and beat may be given the same colour in Preferences; the two lights then look the same.
- The web meets WCAG 2.2 AA with two known exceptions: 1.4.10 Reflow
  ([ADR-0052](0052-web-wcag-aa-zoom-to-200-middle-scrolls.md)) and, for these lights, 1.4.1 Use
  of Color, a level A rule.
- The views already draw this.
- Documents changed with this ADR: REQUIREMENTS (`NF-6`, the decisions table), UI-SPEC §2.2 and
  §10, PREFERENCES (*Sound colours*), views.md §11 item 10, and the ADR index.

## Alternatives considered

| Option | Rejected because |
|---|---|
| The normal light hollow, the accented one filled | The lights stay as drawn: all filled circles |
| A `>` mark on the accented light | The same: nothing is added inside the lights |
| The accented light as a rounded square | The same: every light is a circle |
