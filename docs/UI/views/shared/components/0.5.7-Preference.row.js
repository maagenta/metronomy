// 0.5.7 Preference row: <mt-preference-row label="Sound set" detail="Woodblock" value="Woodblock"></mt-preference-row>
// A row of Preferences: a title, an optional subtitle, and on the right a value,
// a switch or › (UI-SPEC §9). Give it one of value, switch or link, or none of them
// for a title over other controls, as in a sheet.
//   label   the title.
//   detail  the subtitle, if any.
//   value   the current value, in blue.
//   switch  on | off: a switch (0.0.8) instead of a value.
//   link    a › (0.0.3) instead of a value: the row opens a screen.
//           With switch too, a split row, as Android's Wi-Fi row: the text opens the screen, and a
//           thin divider sets off the switch, which turns it on or off without opening it (MIDI).
//   icon    rest: an icon before the title, in blue: the quarter rest of music notation, a filled
//           glyph, the sign of silence, for the pause between items of the
//           setlist sheet (4.5.6). Not two bars, which read as the Pause key. None by default.
//   style   added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-preference-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-preference-row">${css}</style>`);

  customElements.define("mt-preference-row", class extends HTMLElement {
    static observedAttributes = ["label", "detail", "value", "switch", "link", "icon", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? ";" + this.getAttribute("style") : "";
      const detail = this.hasAttribute("detail") ? `<div style="margin-top:4px;font-size:14px;color:#9a9a9a">${this.getAttribute("detail")}</div>` : "";
      const sw = this.hasAttribute("switch") ? mt.switch({ on: this.getAttribute("switch") === "on" }) : "";
      const end = this.hasAttribute("switch") && this.hasAttribute("link")
        ? `<span aria-hidden="true" style="flex-shrink:0;width:1px;height:32px;background:#4a4845;margin-right:4px"></span>${sw}`
        : this.hasAttribute("switch") ? sw
        : this.hasAttribute("link") ? mt.chevron
        : `<span style="flex-shrink:0;font-size:15px;color:#6bb7d9">${this.getAttribute("value") ?? ""}</span>`;
      const icon = this.getAttribute("icon") === "rest"
        ? `<svg width="24" height="24" viewBox="290 0 480 1190" fill="#6bb7d9" aria-hidden="true" style="flex-shrink:0"><path d="M502 19 C490 20 479 28 476 36 C473 46 479 62 485 75 L562 249 C570 270 575 284 572 296 C569 306 560 314 551 324 L344 523 C335 533 331 542 332 544 C332 551 335 555 535 822 C496 814 459 811 429 817 C391 824 359 841 335 870 C313 896 303 924 303 947 C303 975 314 1003 337 1032 C371 1077 421 1128 457 1160 C469 1170 480 1174 490 1170 C501 1166 506 1156 503 1145 C498 1125 476 1084 457 1044 C445 1017 440 993 443 970 C446 947 457 930 475 919 C492 909 514 907 539 911 C581 918 625 929 653 938 C671 944 684 953 697 949 C707 946 710 936 707 924 C704 911 692 888 680 863 L560 622 C553 604 550 588 555 572 C559 559 569 549 580 537 L745 375 C752 368 757 362 756 357 C755 350 750 344 744 337 L514 27 C509 21 505 19 502 19 Z"></path></svg>`
        : "";
      this.innerHTML = `<div style="display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 20px;box-sizing:border-box${more}">${icon}<div style="flex:1;min-width:0"><div style="font-size:18px;color:#f2f2f2">${this.getAttribute("label") ?? ""}</div>${detail}</div>${end}</div>`;
    }
  });
})();
