// 0.4.4 Action row: <mt-action-row></mt-action-row>
// Save · Reset · Volume (UI-SPEC §2.2), grey icon buttons (0.0.6), each with its name under
// it, in equal columns: three, under those of the stats row (0.4.2), or four with Polyrhythm.
//   polyrhythm  the Pattern tab's Polyrhythm button, between Reset and Volume
//               (ADR-0015).
//   vibration   Vibration only (1.8): Volume in a darker grey, as disabled, with
//               the vibration icon.
//   style       added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-action-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-action-row">${css}</style>`);

  // The icons of its grey buttons (0.0.6).
  const icons = {
    save: `<svg width="36" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 3h11l3 3v15H5z"></path><path d="M8 3v5h7V3"></path><circle cx="12" cy="15" r="2.5"></circle></svg>`,
    reset: `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"></path><path d="M3 4v5h5"></path></svg>`,
    polyrhythm: `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><circle cx="12" cy="12" r="11"></circle><circle cx="12" cy="12" r="7.5"></circle><circle cx="12" cy="12" r="4"></circle><path d="M10.47 1.11A11 11 0 0 1 13.53 1.11L13.04 4.57A7.5 7.5 0 0 0 10.96 4.57ZM22.89 10.47A11 11 0 0 1 22.89 13.53L19.43 13.04A7.5 7.5 0 0 0 19.43 10.96ZM13.53 22.89A11 11 0 0 1 10.47 22.89L10.96 19.43A7.5 7.5 0 0 0 13.04 19.43ZM1.11 13.53A11 11 0 0 1 1.11 10.47L4.57 10.96A7.5 7.5 0 0 0 4.57 13.04ZM12.91 4.56A7.5 7.5 0 0 1 14.93 5.10L13.56 8.32A4 4 0 0 0 12.49 8.03ZM17.99 16.51A7.5 7.5 0 0 1 16.51 17.99L14.41 15.19A4 4 0 0 0 15.19 14.41ZM5.10 14.93A7.5 7.5 0 0 1 4.56 12.91L8.03 12.49A4 4 0 0 0 8.32 13.56Z" fill="currentColor" stroke="none"></path></svg>`,
    vibration: `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="4" width="8" height="16" rx="1.5"></rect><path d="M5 8v8M2.5 10v4M19 8v8M21.5 10v4"></path></svg>`,
    sound: `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"></path><path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11"></path></svg>`,
  };

  customElements.define("mt-action-row", class extends HTMLElement {
    static observedAttributes = ["polyrhythm", "vibration", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const polyrhythm = this.hasAttribute("polyrhythm") ? "\n" + mt.iconButton({ label: "Polyrhythm", icon: icons.polyrhythm, name: "Polyrhythm" }) : "";
      this.innerHTML = `<div id='gxcjt' style="display: grid; grid-template-columns: repeat(${polyrhythm ? 4 : 3}, 1fr); justify-items: center; align-items: center; margin-top: 15px; flex-shrink: 0${more}">
${mt.iconButton({ label: "Save preset", icon: icons.save, name: "Save" })}
${mt.iconButton({ label: "Reset", icon: icons.reset, name: "Reset" })}${polyrhythm}
${this.hasAttribute("vibration") ? mt.iconButton({ label: "Volume, unavailable: vibration only", icon: icons.vibration, name: "Volume", style: "color: #5e5d5a" }) : mt.iconButton({ label: "Volume", icon: icons.sound, name: "Volume" })}
</div>`;
    }
  });
})();
