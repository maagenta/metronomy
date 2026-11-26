// 0.8.7 Input row: <mt-input-row action="Next item" detail="Live mode" inputs="Right, Down, Page Down" button="Add key"></mt-input-row>
// A row of Key mapping (5.2.6) or MIDI mapping (5.2.7): the action, and under it the inputs that
// trigger it as chips with × (a tap removes one), and a button at the end of them that adds one: Add
// key waits for a key press (5.2.6.1), Learn for the next Note On or Control Change (5.2.7.1). An action
// may have several inputs or none (PREFERENCES §5). An input belongs to one action at most.
//   action   the action's name.
//   detail   when it applies, in small grey text: Live mode, Outside live mode.
//   inputs   its inputs, separated by commas: Page Down, Note 60, CC 64. None: "No keys" is shown.
//   button   the blue button at the end of the chips (default Add key).
//   waiting  the button is Listening…, outlined, as in 5.2.7.1.
//   style    added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-input-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-input-row">${css}</style>`);

  customElements.define("mt-input-row", class extends HTMLElement {
    static observedAttributes = ["action", "detail", "inputs", "button", "waiting", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const inputs = (this.getAttribute("inputs") ?? "").split(",").map(i => i.trim()).filter(Boolean);
      const waiting = this.hasAttribute("waiting");
      const button = this.getAttribute("button") ?? "Add key";
      const detail = this.getAttribute("detail");
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const chip = i => `<span style="display: inline-flex; align-items: center; gap: 2px; height: 32px; padding: 0 4px 0 12px; border-radius: 16px; background: #3a3936; font-size: 14px; color: #f2f2f2">${i}<button aria-label="Remove ${i}" style="width: 28px; height: 28px; padding: 0; background: none; border: 0; color: #9a9a9a; display: flex; align-items: center; justify-content: center"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button></span>`;
      this.innerHTML = `<div style="padding: 12px 20px; min-height: 76px; box-sizing: border-box${waiting ? "; background: #33322f" : ""}${more}">
<div style="display: flex; align-items: baseline; gap: 10px"><span style="font-size: 18px; color: #f2f2f2">${this.getAttribute("action") ?? ""}</span>${detail ? `<span style="font-size: 13px; color: #9a9a9a">${detail}</span>` : ""}</div>
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px">
${inputs.length ? inputs.map(chip).join("") : `<span style="font-size: 14px; color: #9a9a9a">${button === "Learn" ? "No input" : "No keys"}</span>`}
<button style="height: 32px; padding: 0 12px; border-radius: 16px; background: none; border: 1px solid ${waiting ? "#6bb7d9" : "#5a5853"}; font-size: 14px; color: #6bb7d9">${waiting ? "Listening…" : "+ " + button}</button>
</div>
</div>`;
    }
  });
})();
