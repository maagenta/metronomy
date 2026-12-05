# Assets

Where every bundled sound and font comes from (`DI-5`,
[ADR-0013](docs/adr/0013-open-source-and-licensing.md) §4). A file of either kind has its row here
before it is committed.

## Sounds

In the `tickwave` repository; the apps carry them.

| Files | What | Source | Licence | Author |
|---|---|---|---|---|
| `tickwave/sounds/metronome/*.ogg` (5) | Metronome group: Knock, Woodblock, Marimba, Beep, Ping | Synthesized by `tickwave/sounds/generate.py`; no recordings | The project's, Apache-2.0 | The project |
| `tickwave/sounds/drums/*.ogg` (45) | Drum kit group | Samples of Fluid (R3), made by `tickwave/sounds/render_drums.py`; details in `drums/CREDITS.txt` ([ADR-0060](docs/adr/0060-drum-kit-from-fluid-r3-mit.md)) | MIT (`drums/LICENSE-MIT.txt`), to be shown by each app | Frank Wen and the contributors named in `CREDITS.txt` |

The built-in sound sets have no files of their own: each is a Metronome sound
([ADR-0047](docs/adr/0047-built-in-sets-are-the-metronome-sounds-at-three-pitches.md)). The user's
own sounds (*My sounds*) are not bundled.

## Fonts

In `docs/UI/views/shared/assets/`, used by the mockups. The licence is the one each file declares.

| Files | Source | Licence | Author |
|---|---|---|---|
| `Rubik-VariableFont_wght.ttf`, `Rubik-Italic-VariableFont_wght.ttf` | [The Rubik Project](https://github.com/googlefonts/rubik) | SIL Open Font License 1.1 | The Rubik Project Authors; designed by Hubert and Fischer |
| `lobster.otf` | [The Lobster Project](https://github.com/impallari/The-Lobster-Font) | SIL Open Font License 1.1, Reserved Font Name "Lobster" | The Lobster Project Authors; Impallari Type |

## Images

None bundled yet. The icons of the mockups are drawn by their components.
