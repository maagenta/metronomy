// 0.4.1 Collapse chevron: <mt-collapse-chevron></mt-collapse-chevron>
// The chevron that hides the stats row (or the tempo % buttons), the transport
// row and the action row (views.md 1.5).
//   (none)     open: a button with the chevron pointing down. A press rotates
//              the chevron; it is meant to hide the three rows, but their own
//              inline display wins over that rule, as it did before the components.
//   collapsed  the chevron alone, pointing up: on the web, the tab left at the foot when the bar
//              is hidden (web 1.5).
//   maximized  the small chevron above the controls of the rhythm editor (2.1), and above the
//              collapsed controls of the Metronome tab (1.5), which take the same shape.
//   style      added to the chevron row's own style (the button's, when maximized).
// Its name for a screen reader is what it does there (ADR-0053): the title of what holds it on the
// web; on the phone, to hide the controls, to open the rhythm editor in the Pattern tab, to show
// them again, or to go back from the editor.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  // The button and the rows it hides live in different components, so the
  // rule that hides them uses :has().
  const css = `
mt-collapse-chevron{display:contents !important}
:root:has(#nnugn[aria-expanded="false"]) #ahugx, :root:has(#nnugn[aria-expanded="false"]) #zayxs, :root:has(#nnugn[aria-expanded="false"]) #gxcjt{display:none}
#nnugn[aria-expanded="false"] svg{transform:rotate(180deg)}
#nnugn svg{transition:transform .2s}
mt-collapse-chevron[collapsed] #nnugn svg{transform:rotate(180deg)}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-collapse-chevron">${css}</style>`);

  customElements.define("mt-collapse-chevron", class extends HTMLElement {
    static observedAttributes = ["collapsed", "maximized", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const chevron = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"></path></svg>`;
      const named = d => this.closest("[title]")?.title || d;
      const bare = "padding: 0; border: 0; background: none; color: #9a9a9a";
      const button = (label, extra, style, drawing) =>
        `<button type="button" id='nnugn' aria-label="${label}"${extra} style="${style}">${drawing}</button>`;
      const round = `width: 56px; height: 28px; display: flex; align-items: center; justify-content: center; ${bare}`;
      if (this.hasAttribute("maximized")) {
        const label = named(document.querySelector("mt-rhythm-grid") ? "Back to the Pattern tab" : "Show the controls");
        this.innerHTML = button(label, ` title="Collapse controls"`, `position: relative; flex-shrink: 0; margin: 548.077px 0 0 169.843px; width: 47px; height: 12px; display: flex; align-items: center; justify-content: center; padding: 0; border: 0; background: none; color: #9a9a9a; cursor: pointer${more}`, `<svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="2.33" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16,9 9,2 2,9"></polyline></svg>`);
      } else if (this.hasAttribute("collapsed")) {
        this.innerHTML = `<div id='mlvsi' style="display: flex; justify-content: center; margin-top: auto; flex-shrink: 0${more}">${button(named("Show the controls"), "", round, chevron)}</div>`;
      } else {
        // The Pattern tab's chevron opens the rhythm editor; on the web the tab's title says what it does.
        const opens = !this.closest("[title]") && document.querySelector("mt-mini-grid");
        const state = opens ? "" : ` aria-expanded="true" onclick="this.setAttribute('aria-expanded', this.getAttribute('aria-expanded') !== 'true')"`;
        this.innerHTML = `<div id='mlvsi' style="display: flex; justify-content: center; margin-top: 30px; flex-shrink: 0${more}">${button(named(opens ? "Open the rhythm editor" : "Hide the controls"), ` title="Collapse controls"${state}`, `${round}; cursor: pointer`, chevron)}</div>`;
      }
    }
  });
})();
