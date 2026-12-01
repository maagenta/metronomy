// 0.8.1 Text field: <mt-text-field label="Name" value="Funk groove"></mt-text-field>
// A one-line text field with its label sitting on the top edge, as the name of a preset or a
// setlist in the editors (4.3, 4.4). It takes the width of its row.
//   label        what the text is: on the edge of the field, and read by screen readers.
//   value        what the field holds.
//   placeholder  the grey text shown while the field is empty.
//   numeric      opens the number keyboard, for a count (5.2.10).
//   suffix       a word at the right inside the field (bars).
//   helper       a small line under the field.
//   error        a message under the field in place of the helper, and the field in red.
//   focused      the field drawn as it is while it is being typed in: blue edge.
//   surface      the colour behind the label, where the field sits on something other than the screen
//                (default #282725; a dialog is #2f2e2c).
//   style        added to the field's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-text-field{display:contents !important}
mt-text-field input::placeholder{color:#9a9a9a;opacity:1}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-text-field">${css}</style>`);

  customElements.define("mt-text-field", class extends HTMLElement {
    static observedAttributes = ["label", "value", "placeholder", "helper", "error", "focused", "surface", "numeric", "suffix", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const label = this.getAttribute("label") ?? "";
      const error = this.getAttribute("error");
      const helper = this.getAttribute("helper");
      const edge = error ? "#e57373" : this.hasAttribute("focused") ? "#6bb7d9" : "#5a5853";
      const tint = error ? "#e57373" : this.hasAttribute("focused") ? "#6bb7d9" : "#9a9a9a";
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const note = error ?? helper;
      this.innerHTML = `<div style="margin: 14px 16px 0; flex-shrink: 0${more}">
<label style="position: relative; display: flex; align-items: center; height: 56px; box-sizing: border-box; border: ${this.hasAttribute("focused") ? 2 : 1}px solid ${edge}; border-radius: 6px; padding: 0 16px">
<span style="position: absolute; top: -9px; left: 12px; padding: 0 4px; background: ${this.getAttribute("surface") ?? "#282725"}; font-size: 13px; color: ${tint}">${label}</span>
<input type="text"${this.hasAttribute("numeric") ? ' inputmode="numeric"' : ""} value="${this.getAttribute("value") ?? ""}" placeholder="${this.getAttribute("placeholder") ?? ""}" aria-label="${label}" style="flex: 1; min-width: 0; padding: 0; background: none; border: 0; outline: none; color: #f2f2f2; font: inherit; font-size: 18px">
${this.getAttribute("suffix") ? `<span style="flex-shrink: 0; margin-left: 8px; font-size: 16px; color: #9a9a9a">${this.getAttribute("suffix")}</span>` : ""}
</label>
${note ? `<div style="margin: 6px 16px 0; font-size: 13px; color: ${error ? "#e57373" : "#9a9a9a"}">${note}</div>` : ""}
</div>`;
    }
  });
})();
