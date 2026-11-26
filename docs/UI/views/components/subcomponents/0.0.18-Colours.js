// 0.0.18 Colours: ${mt.swatch({ colour: "red" })}
// The seven named colours of Sound colours (PREFERENCES, DATA-FORMAT §3), and a round swatch of one.
// mt.colours has the name shown and the colour, tuned for the dark theme, the only one (ADR-0035).
//   colour  red | orange | yellow | green | blue | purple | white.
//   size    the swatch's diameter in px (default 28).
//   style   added to the swatch's own style.
mt.colours = {
  red: { name: "Red", hex: "#e5484d" },
  orange: { name: "Orange", hex: "#f07a12" },
  yellow: { name: "Yellow", hex: "#e3cf1a" },
  green: { name: "Green", hex: "#4cc38a" },
  blue: { name: "Blue", hex: "#5aa9e6" },
  purple: { name: "Purple", hex: "#a78bfa" },
  white: { name: "White", hex: "#f2f2f2" },
};
mt.swatch = ({ colour, size = 28, style = "" }) =>
  `<span aria-hidden="true" style="width: ${size}px; height: ${size}px; box-sizing: border-box; flex-shrink: 0; border-radius: 50%; background: ${mt.colours[colour].hex}; border: 2px solid rgba(255,255,255,.25)${style ? "; " + style : ""}"></span>`;
