# ADR-0069 — The light of the current beat keeps its size and is marked by its white ring alone

- **Status:** Accepted; implemented on the web and Android on 2026-12-11
- **Date:** 2026-12-11
- **Platform:** Common (the web, Android; iOS when it draws the lights)
- **Amends:** UI-SPEC §2.2 *Current beat* (the light grew +20 % with up to 7 beats, +15 % in a
  compact row)

## Context

While playing, the light of the current beat grew by 20 % (15 % from 8 beats) and took a white ring
outside its own. With 7 beats in one row a light has about 51 dp of width on a 411 dp phone and
44 dp on a 360 dp one, since the lights are fitted to the width (Android, 2026-12-10). The grown
light with its ring measured about 59 dp, so it covered part of the lights on either side. The
owner saw it on a phone and compared five fixes, drawn to scale: smaller lights, growing only when
there is room, growing less, a halo cutting the neighbours, and an inner white ring.

## Decision

1. **The light of the current beat never grows**, whatever the number of beats and the width. It
   keeps its size and is marked by the white ring outside its own: 3 px with up to 7 beats, 2 px in
   a compact row, as before.
2. The same holds for the still frames (`current`), full screen and Live mode, and for the views
   and the style guide.

## Consequences

- No light covers another, nor is cut off at the screen edge, at any width or number of beats.
- The lights keep the size they have today; none has to shrink to make room for the grown one.
- The beat is less of a jump: the white ring is the only mark. It is still seen clearly on the dark
  background.
- Full screen keeps its lights at 84 % of the width, not 92 %: the white ring still reaches 6 px
  past the light.

## Alternatives considered

| Alternative | Why not |
|---|---|
| Lights small enough for the grown one to fit | With 7 beats they drop from about 37 to 27 dp |
| Grow only when the row has room | The owner chose one look for every row |
| Grow less (8 %) with a 2 px ring | Smaller lights still, and the overlap comes back on narrow screens |
| A halo in the background colour that cuts the neighbours | It still covers them |
| A white ring inside the light | Changes the look of the lights more than needed |
