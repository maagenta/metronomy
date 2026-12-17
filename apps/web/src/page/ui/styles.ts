// The page's CSS, added once (ADR-0040 item 1, as the mockups add each component's): the
// components' own rules, the bar of the Metronome and Pattern tabs as the web views' heads lay it
// out, and the CSS half of 0.9.3 Responsive. Sizes are px: the text keeps the app's own sizes
// (ADR-0051). No text can be selected but what is typed in (UI-SPEC §8), and nothing dragged.

const UPRIGHT = "(orientation: portrait), (max-width: 1279px)";

const css = `
mt-app,mt-main-tab,mt-rhythm-editor,mt-top-nav,mt-library,mt-live,mt-menu,mt-windows,mt-onboarding,mt-dialogs,
mt-beat-lights,mt-mini-grid,mt-counters-row,mt-animation-track,mt-screen-flash,mt-rhythm-grid,mt-stats-row,
mt-transport-row,mt-action-row,mt-tempo-percent-buttons,mt-bpm-strip,mt-tempo-slider,mt-tempo-marking,
mt-editor-transport,mt-full-screen-button,mt-snack-slot,mt-snackbar,mt-slider,mt-number-field,mt-dropdown,
mt-help,mt-sheet,mt-preset-editor,mt-setlist-editor,mt-chooser,mt-prefs,mt-general,mt-export{display:contents}
body{margin:0;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
input,textarea,[contenteditable="true"]{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
*{-webkit-user-drag:none}
a{color:#7cc4e4}a:hover{color:#a9dcf2}
button{font-family:inherit;cursor:pointer}
button:disabled{cursor:default}
input,textarea{font-family:inherit}
:focus-visible{outline:3px solid #6bb7d9;outline-offset:2px;border-radius:4px}
[role=listbox]::-webkit-scrollbar{width:6px;height:6px}
[role=listbox]::-webkit-scrollbar-thumb{background:#9a9a9a;border-radius:3px}
[role=listbox]::-webkit-scrollbar-track,[role=listbox]::-webkit-scrollbar-corner{background:transparent}
.mt-close:hover{background:#3a3936 !important;color:#f2f2f2 !important}
#tpnav a[data-tab]:not([aria-current]):hover{color:#ffffff !important;background:#2c2b29 !important}
#tpnav button[data-menu]:not([aria-current]):hover{background:#2c2b29 !important;color:#ffffff !important}
mt-bpm-strip #bpmlb{cursor:text;caret-color:#6bb7d9}
mt-bpm-strip #bpmlb:focus{outline:none;background:#282725;box-shadow:inset 0 0 0 3px #6bb7d9}
mt-bpm-strip #mnsgn:hover,mt-bpm-strip #plsgn:hover{color:#ffffff !important}
mt-full-screen-button #fulbt:hover{color:#f2f2f2 !important}
.mt-row:hover{background:#353432}
.mt-row[data-selected]{background:#3a3a38 !important}

/* The bar of the Metronome and Pattern tabs (web 1, 2): the trainer and the timer in the left
   group, after Volume; Play in the middle of the bar, under the tab; the stats row's columns join
   the bar, Beats/bar and Clicks/beat against the tempo, Tap tempo at the right end. */
#mnbar #gxcjt{display:flex !important;padding:0;margin-top:0 !important;gap:8px;justify-content:flex-start}
#mnbar #zayxs{display:flex !important;padding:0;margin-top:0 !important;justify-content:flex-start;gap:8px}
#mnbar #zayxs > :nth-child(2){position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
#mnbar mt-stats-row > #ahugx{display:contents !important}
#mnbar #olkmq,#mnbar #crfxj,#mnbar #oxetz{width:100px;text-align:center}
#mnbar #olkmq{margin-left:0;width:108px}
#mnbar #crfxj{margin-right:16px;padding-right:0;border-right:1px solid #3a3936;width:124px;box-sizing:border-box}
#mnbar #oxetz{order:1;width:96px;margin-left:11px;padding-left:20px;border-left:1px solid #3a3936}

/* 0.9.3 Responsive */
#bmiyk{min-width:1280px;min-height:640px}
#bmiyk:has(#wmain){min-height:380px}
@media (max-height: 639px){#wmain{padding-bottom:28px !important}#stage #grdpt{margin-block:0 !important}}
#wmain.mt-scrolls{overflow-y:auto;padding-left:0 !important;padding-right:0 !important;padding-bottom:28px !important;justify-content:flex-start !important}
#wmain.mt-scrolls[style*="flex-direction: column"]{align-items:flex-start !important}
#wmain.mt-scrolls > *{margin-left:auto;margin-right:auto}
#wmain:not([style*="flex-direction: column"]){align-items:flex-start !important}
#wmain[style*="flex-direction: column"]{justify-content:flex-start !important}
#wmain > :first-child{margin-top:auto}
#wmain > :last-child{margin-bottom:auto}
.mt-window{max-width:calc(100% - 48px)}
#lbcol{max-width:calc(100% - 48px)}
@media (orientation: landscape) and (min-width: 1280px) and (max-width: 1439px){
#mnbar #zayxs > :nth-child(2){position:static !important;transform:none !important;margin-left:16px}
}
#lvpnl{display:none;position:relative;box-sizing:border-box;background:#2f2e2c;overflow-y:auto;scrollbar-width:none}
#lvsheet{display:flex}
@media (orientation: landscape) and (min-width: 1000px){
#lvpnl{display:block;flex:none;width:clamp(300px,28vw,420px);margin:12px 16px 16px 0;border-radius:14px}
#lvsheet{display:none !important}
#schdr button[data-setlist]{display:none}
}
@media (orientation: portrait){
#lvbody{flex-direction:column !important}
#lvpnl{display:block;flex:none;max-height:33%;border-top:1px solid #3a3936}
#lvsheet{display:none !important}
#schdr button[data-setlist]{display:none}
}
#lbdet{display:none}
@media (min-width: 720px){
#lbmain[data-split]{justify-content:flex-start !important;gap:20px;padding:8px 24px 24px !important}
#lbmain[data-split] #lbcol{width:clamp(320px,36vw,480px) !important;max-width:none;flex:none}
#lbdet{display:block;flex:1;min-width:0;overflow-y:auto;scrollbar-width:none;background:#2f2e2c;border-radius:14px;padding-top:20px}
#lbdhd{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:0 22px 16px}
#lbdtt{margin:0;font-size:26px;font-weight:600}
#lbdsb{margin-top:4px;font-size:15px;color:#bdbdbd}
#lbdbt{display:flex;gap:10px;margin-left:auto}
#lbdbt button{height:48px;min-width:48px;padding:0 20px;border:0;border-radius:10px;font:600 16px Rubik,system-ui,sans-serif;white-space:nowrap}
#lbded{background:#3a3936;color:#f2f2f2}
#lbdgo{background:#ff5a1f;color:#1e1d1b}
}
@media ${UPRIGHT}{
#bmiyk{min-width:600px}
#mnbar{height:auto !important;flex-wrap:wrap;row-gap:12px;padding:14px 32px 22px !important}
#mnbar > span[style*="flex: 1"]{display:none}
#mnbar #olkmq{order:1;margin-left:auto !important}
#mnbar #crfxj{order:2}
#mnbar #mntmp{order:3}
#mnbar #oxetz{order:4;margin-right:auto}
#mnbar::after{content:"";order:5;flex-basis:calc(100% + 64px);height:1px;margin:0 -32px;background:#3a3936}
#mnbar #gxcjt{order:6}
#mnbar > span[aria-hidden]{order:7}
#mnbar #zayxs{order:8;margin-left:auto;min-height:66px}
#mnbar #zayxs > :nth-child(2){top:auto !important;bottom:51px;transform:translate(-50%,50%) !important}
#mnbar > div[style*="width: 300px"]{order:1;margin-left:auto}
#rgctl{height:auto !important;grid-template-columns:1fr 1fr !important;grid-template-areas:"mid mid" "left right";row-gap:12px;padding:14px 24px 16px !important}
#rgctl > div:nth-of-type(2){grid-area:left}
#rgctl > div:nth-of-type(3){grid-area:mid;justify-self:center}
#rgctl > div:nth-of-type(4){grid-area:right}
#rgctl::after{content:"";grid-row:1;grid-column:1/3;align-self:end;height:1px;margin:0 -24px -7px;background:#3a3936}
}
@media (max-width: 719px){
#tpnav span[data-name]{display:none}
#mnbar #mntmp{order:0;flex-basis:100%;justify-content:center !important}
#mnbar #olkmq{margin-left:auto !important}
#mnbar #zayxs > :nth-child(2){position:static !important;transform:none !important}
#mnbar #zayxs{gap:4px}
#rgctl > div:nth-of-type(4){zoom:.78;justify-self:end}
}
@media (max-width: 927px){
#obcrd{width:468px !important;height:min(660px, 100% - 16px) !important}
#obart{top:72px !important;right:24px;width:auto !important;bottom:auto !important;height:min(260px, 40%)}
#obtxt{left:24px !important;right:24px !important;top:calc(72px + min(260px, 40%) + 28px) !important;bottom:96px;overflow-y:auto}
}
@media (max-width: 899px){
#mnbar{padding-left:20px !important;padding-right:20px !important}
#mnbar::after{flex-basis:calc(100% + 40px);margin:0 -20px}
#mnbar #olkmq{width:108px !important}
#mnbar #crfxj{width:124px !important;margin-right:10px !important}
#mnbar #oxetz{margin-left:8px !important;padding-left:12px !important}
}
/* On a phone on its side the windows are low: the preset editor scrolls, and they take more room. */
html[data-phone] #vcntr{flex-shrink:0 !important;min-height:auto !important}
html[data-phone] .mt-window{max-height:calc(100% - 48px) !important}
/* A phone upright, when the web app is asked for on one (index.html sets data-phone). */
@media (max-width: 599px){
html[data-phone] #bmiyk{min-width:0}
html[data-phone] #tpnav{display:flex !important;padding:0 4px !important}
html[data-phone] #tpnav > div:first-child{display:none !important}
html[data-phone] #tpnav nav{flex:3;gap:0 !important}
html[data-phone] #tpnav > div:last-child{flex:1}
html[data-phone] #tpnav a,html[data-phone] #tpnav button{flex:1 1 0;min-width:0;height:56px !important;flex-direction:column;justify-content:center;gap:4px !important;padding:0 !important;font-size:12px !important}
html[data-phone] #tpnav a > span{bottom:-4px !important}
html[data-phone] #mnbar{padding:12px 12px 16px !important}
html[data-phone] #mnbar::after{flex-basis:calc(100% + 24px);margin:0 -12px}
html[data-phone] #mnbar #gxcjt,html[data-phone] #mnbar #zayxs{flex:0 0 100%;margin:0 !important;justify-content:space-evenly}
html[data-phone] #mnbar > span[aria-hidden]{display:none}
html[data-phone] #mnbar #olkmq,html[data-phone] #mnbar #crfxj,html[data-phone] #mnbar #oxetz{flex:1 1 26%;width:auto !important;min-width:0;margin:0 !important;padding:0 !important;border:0 !important}
html[data-phone] #mnbar #olkmq > div:first-child,html[data-phone] #mnbar #crfxj > div:first-child,html[data-phone] #mnbar #oxetz > div:first-child{letter-spacing:.08em !important;white-space:nowrap}
html[data-phone] #tmpop{left:8px;right:8px !important;width:auto !important}
html[data-phone] mt-snackbar > [role=status]{left:8px !important;right:8px !important;width:auto !important;margin:0 !important}
html[data-phone] #rgctl{grid-template-columns:100% !important;grid-template-areas:"mid" "right" "left";justify-items:center;padding:12px 12px 16px !important}
html[data-phone] #rgctl #crow{gap:16px !important}
html[data-phone] #obcrd{width:calc(100% - 24px) !important}
html[data-phone] #rgctl::after{display:none}
html[data-phone] #rgctl > div:nth-of-type(3){width:100% !important}
html[data-phone] #rgctl > div:nth-of-type(4){justify-self:center}
}
/* Reduced motion stops the app's own movements, never the music's (UI-SPEC §8, Motion). */
@media (prefers-reduced-motion: reduce){.mt-anim{transition:none !important;animation:none !important}}
`;

export function addStyles() {
  if (document.querySelector("style[data-mt]")) return;
  const style = document.createElement("style");
  style.dataset.mt = "";
  style.textContent = css;
  document.head.append(style);
}
