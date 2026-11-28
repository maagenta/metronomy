// The window sizes every table in index.html shows, in CSS px: the space the page gets inside the
// browser, not the screen. A new size is one line here.
//   w, h      the window's inner size.
//   kind      "wide" (landscape, 1280 px or more) or "upright" (portrait, or narrower than 1280):
//             the two layouts of 0.9.3 Responsive.
//   note      where a window of that size is found.
window.RESPONSIVE_SIZES = [
  { w: 1280, h: 640, kind: "wide", note: "The smallest wide window" },
  { w: 1440, h: 789, kind: "wide", note: "13\" MacBook Air" },
  { w: 1920, h: 969, kind: "wide", note: "Full HD monitor" },
  { w: 2560, h: 1271, kind: "wide", note: "1440p monitor" },
  { w: 720, h: 900, kind: "upright", note: "The narrowest upright window" },
  { w: 960, h: 1000, kind: "upright", note: "Half a Full HD monitor" },
  { w: 1080, h: 1790, kind: "upright", note: "Full HD monitor turned upright" },
];
