// The app's texts, from the strings the three apps share (ADR-0050): apps/shared/strings/en.json,
// imported as it is. Screens never write a text of their own; they ask for it here:
//
//   t("play")                                   → "Play"
//   t("tempo_bpm", { n: 120 })                  → "120 BPM"
//   t("beats_per_bar", { n: 1 })                → "1 beat per bar"
//   t("item_of", { position: "2", count: "5" }) → "Item 2 of 5"
//
// {n} is a whole number, written in the language's way and choosing the plural form; any other
// placeholder is a text the screen has already written. English only in this version (NF-7).
import en from "../../shared/strings/en.json" with { type: "json" };

export type StringKey = keyof typeof en;
type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

const locale = "en";
const plurals = new Intl.PluralRules(locale);
const numbers = new Intl.NumberFormat(locale);

/** Whether a text exists: for keys made at run time, as a control's help. */
export function hasText(key: string): key is StringKey {
  return Object.prototype.hasOwnProperty.call(en, key);
}

export function t(key: StringKey, args: { n?: number; [name: string]: string | number | undefined } = {}): string {
  const entry = en[key] as string | Plural | undefined;
  if (entry === undefined) return key;
  const text = typeof entry === "string" ? entry : entry[plurals.select(args.n ?? 0)] ?? entry.other;
  return text.replace(/\{([a-z][a-z0-9_]*)\}/g, (whole, name: string) => {
    const value = args[name];
    if (value === undefined) return whole;
    return name === "n" ? numbers.format(Number(value)) : String(value);
  });
}
