# Strings

The texts of the three apps, written once ([ADR-0050](../../../docs/adr/0050-one-source-of-strings-for-the-three-apps.md)).
English only in this version ([NF-7](../../../docs/REQUIREMENTS.md#15-non-functional)).

| File | What it is |
|---|---|
| `en.json` | The texts: the one place where a text is written or changed |
| `generate.py` | Writes Android's and iOS's files from the JSON; only Python's standard library |

After changing a text, run:

```
python3 apps/shared/strings/generate.py            # writes the files
python3 apps/shared/strings/generate.py --check    # fails if one is out of date (CI)
```

| App | Its file | How |
|---|---|---|
| Android | `android/app/src/main/res/values/strings.xml` | written by `generate.py`, committed, never edited by hand |
| iOS | `ios/metronomy/Localizable.xcstrings` | written by `generate.py`, committed, never edited by hand |
| Web | none | `web/src/strings.ts` imports `en.json` as it is |

## The rules of the JSON

- **A key** is lower case letters, digits and `_`, starting with a letter, and no Java keyword,
  as Android needs: `tap_tempo`, `beats_per_bar`. It names what the text is for, not the text.
- **A text** is a string: `"play": "Play"`.
- **A placeholder** is a name in braces. `{n}` is a whole number: the app passes the number, and
  each platform writes it in the language's way. Any other name is a text the app has already
  written: `"item_of": "Item {position} of {count}"`.
- **A plural** is an object of the language's plural forms, `zero`, `one`, `two`, `few`, `many`
  and `other`, with `other` always present. It chooses by `{n}`, the only placeholder it may
  hold:

  ```json
  "beats_per_bar": { "one": "{n} beat per bar", "other": "{n} beats per bar" }
  ```

- **Another language**, later, is one more file, `es.json`, with the same keys and placeholders;
  its plurals have the forms of that language. `generate.py` checks both, writes
  `values-es/strings.xml` for Android and adds the language to the same `Localizable.xcstrings`.

## Using them

| App | A text | A number | A plural |
|---|---|---|---|
| Android | `getString(R.string.play)` | `getString(R.string.tempo_bpm, 120)` | `resources.getQuantityString(R.plurals.beats_per_bar, 4, 4)` |
| iOS | `String(localized: "play")` | `String(format: String(localized: "tempo_bpm"), 120)` | `String.localizedStringWithFormat(NSLocalizedString("beats_per_bar", comment: ""), 4)` |
| Web | `t("play")` | `t("tempo_bpm", { n: 120 })` | `t("beats_per_bar", { n: 4 })` |

No screen writes a text of its own.
