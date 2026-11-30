# ADR-0050 — One source of strings for the three apps, in `apps/shared/strings/`

- **Status:** Accepted; implemented (the generator, its checks and the first strings)
- **Date:** 2026-11-29
- **Platform:** Common, Android, iOS, Web
- **Builds on:** [ADR-0046](0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md)
  (`apps/shared/` holds what the apps share), [ADR-0039](0039-android-ios-and-web-on-one-engine.md)
  (one product on three platforms, with the same screens and rules), `NF-7` (English only in this
  version, more languages later).

## Context

Each platform keeps its texts in its own format: `strings.xml` on Android, a string catalog
(`Localizable.xcstrings`) on iOS, and whatever the web chooses. The three apps show the same
screens (ADR-0039), so most of their texts are the same. Written three times, they drift apart:
a label changed on one platform stays old on the others. When more languages come (`NF-7`), each
would be translated three times.

The first version is in English only. Moving the texts of three apps to one place later costs
far more than starting there.

## Decision

1. **The texts live once, in `apps/shared/strings/`**: one JSON file per language, `en.json`
   now. A key names what a text is for (`tap_tempo`); a text is a string; `{n}` is a whole number
   and any other `{name}` a text the app has written; a plural is an object of the language's
   plural forms (`one`, `other`, and the rest where a language has them), chosen by `{n}`. The
   rules are in that folder's `README.md`.

   ```json
   "tempo_bpm": "{n} BPM",
   "beats_per_bar": { "one": "{n} beat per bar", "other": "{n} beats per bar" }
   ```

2. **`generate.py` writes Android's and iOS's files** from the JSON, with Python's standard
   library alone, as the other scripts of the repository: Android's
   `res/values/strings.xml` (`<string>` and `<plurals>`, `%1$d` and `%1$s`), and iOS's
   `Localizable.xcstrings` (plural variations, `%lld` and `%@`). It checks the JSON first: the
   keys Android accepts, `other` in every plural, only `{n}` in a plural, and every language with
   the keys and placeholders of English.

3. **The written files are committed**, each saying that it is generated and must not be edited,
   so Android Studio and Xcode build with nothing to run first. `generate.py --check` fails when
   one is out of date, and runs in CI.

4. **The web needs nothing written:** esbuild imports `en.json` as it is, and
   `apps/web/src/strings.ts` gives the screens `t(key, args)`, with the plural forms and the
   numbers from the browser's `Intl.PluralRules` and `Intl.NumberFormat`. `tsc` checks that every
   key a screen asks for exists.

5. **No screen writes a text of its own**, on any platform.

Example: "Tap tempo" becomes "Tap". It is changed once in `en.json`; `generate.py` writes it into
Android's and iOS's files, and the web has it at its next build.

## Consequences

- One place to change a text, and the three apps say the same.
- When another language comes, it is one more JSON file: `generate.py` writes
  `values-es/strings.xml` and adds it to the same `Localizable.xcstrings`, and the web imports it.
  How the web picks the language, which browsers do not let a user set per site, is decided then.
- A text that has to differ on one platform ("Tap" on a phone, "Click" on a computer) is two keys,
  one used by each; there is no per-platform text in the JSON.
- `en.json` starts with a few texts of the views; it grows as each screen is written.
- Documents changed with this ADR: REQUIREMENTS (`NF-7`, decisions table), TESTING §8, ADR-0046
  (the tree of `apps/`), the ADR index, and the READMEs of `apps/`, `apps/shared/`, and the three
  apps.

## Alternatives considered

| Option | Rejected because |
|---|---|
| Each app keeps its own texts | They drift apart, and each language would be translated three times |
| A TypeScript file as the source | Kotlin and Swift cannot read it, and texts as functions do not convert to Android's or iOS's formats |
| ICU MessageFormat strings (`{n, plural, one {…} other {…}}`) | The web would need a parser library; plural forms as an object map straight onto Android's `<plurals>`, iOS's variations and `Intl.PluralRules` |
| Generating the files at build time, not committing them | Android Studio and Xcode would need Python wired into their builds before anything compiles |
| `@lit/localize` for the web | One more dependency and build tool, for what `t()` and `Intl` already do |
