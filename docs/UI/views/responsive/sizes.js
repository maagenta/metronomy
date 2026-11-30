// The window sizes every table in index.html shows, in CSS px: the space the page gets, not the
// screen's pixels. A new size is one line here.
//   w, h      the window's inner size.
//   device    "computer" or "tablet". The web app is for both, a tablet by touch (ADR-0042); a 7"
//             tablet, under 720 px on its short side, gets the page to get the phone app. A tablet's size is its whole
//             screen, as the web app installed on it shows; in a browser tab its bar takes about
//             70 px from the height.
//   note      where a window of that size is found.
// Whether a size is laid out "wide" or "upright" (0.9.3 Responsive) follows from w and h: wide
// when landscape and at least 1280 px wide, upright otherwise.
window.RESPONSIVE_SIZES = [
  { w: 1280, h: 640, device: "computer", note: "The smallest wide window" },
  { w: 1440, h: 789, device: "computer", note: "13\" MacBook Air" },
  { w: 720, h: 394, device: "computer", note: "13\" MacBook Air at 200 % zoom (ADR-0052)" },
  { w: 1920, h: 969, device: "computer", note: "Full HD monitor" },
  { w: 2560, h: 1271, device: "computer", note: "1440p monitor" },
  { w: 720, h: 900, device: "computer", note: "The narrowest upright window" },
  { w: 960, h: 1000, device: "computer", note: "Half a Full HD monitor" },
  { w: 1080, h: 1790, device: "computer", note: "Full HD monitor turned upright" },
  { w: 600, h: 1024, device: "tablet", note: "7\" Amazon Fire 7, portrait" },
  { w: 1024, h: 600, device: "tablet", note: "7\" Amazon Fire 7, landscape" },
  { w: 744, h: 1133, device: "tablet", note: "8.3\" iPad mini, portrait" },
  { w: 1133, h: 744, device: "tablet", note: "8.3\" iPad mini, landscape" },
  { w: 834, h: 1194, device: "tablet", note: "11\" iPad, portrait" },
  { w: 1194, h: 834, device: "tablet", note: "11\" iPad, landscape" },
  { w: 800, h: 1280, device: "tablet", note: "11\" Android (Galaxy Tab S9), portrait" },
  { w: 1280, h: 800, device: "tablet", note: "11\" Android (Galaxy Tab S9), landscape" },
  { w: 1024, h: 1366, device: "tablet", note: "13\" iPad Pro, portrait" },
  { w: 1366, h: 1024, device: "tablet", note: "13\" iPad Pro, landscape" },
];
