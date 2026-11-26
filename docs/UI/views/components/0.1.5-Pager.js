// 0.1.5 Pager: <mt-pager page="1" count="4"></mt-pager>
// The frame of a page of Onboarding (6): Skip at the top right, and at the foot a dot per page, the
// current one in blue, with Next at the right, or Done on the last page. A swipe also turns the page.
// Skip and Done end the flow and do not show it again (`onboarding_completed`). It sits in the view's
// outer box, which needs position: relative; the page's own content goes between the two.
//   page   the current page, from 1.
//   count  how many pages.
//   style  added to the foot's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-pager{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-pager">${css}</style>`);

  customElements.define("mt-pager", class extends HTMLElement {
    static observedAttributes = ["page", "count", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const page = Number(this.getAttribute("page") ?? 1);
      const count = Number(this.getAttribute("count") ?? 4);
      const last = page === count;
      const more = this.getAttribute("style") ? "; " + this.getAttribute("style") : "";
      const dots = Array.from({ length: count }, (_, i) => `<span style="width: ${i + 1 === page ? 22 : 8}px; height: 8px; border-radius: 4px; background: ${i + 1 === page ? "#6bb7d9" : "#5a5853"}"></span>`).join("");
      this.innerHTML = `${last ? "" : `<button style="position: absolute; right: 8px; top: 8px; z-index: 2; height: 48px; padding: 0 16px; background: none; border: 0; color: #bdbdbd; font-size: 16px">Skip</button>`}
<div style="position: absolute; left: 0; right: 0; bottom: 0; height: 96px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; padding: 0 20px 8px 24px${more}">
<div role="img" aria-label="Page ${page} of ${count}" style="display: flex; gap: 8px">${dots}</div>
<button style="height: 48px; padding: 0 28px; border: 0; border-radius: 24px; background: #6bb7d9; color: #1c1b1a; font-size: 16px; font-weight: 500">${last ? "Done" : "Next"}</button>
</div>`;
    }
  });
})();
