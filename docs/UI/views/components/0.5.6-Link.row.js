// 0.5.6 Link row: <mt-link-row icon="import" label="Import" detail="Load presets and setlists from a file"></mt-link-row>
// A row of the General tab that opens a screen: an icon, a title, a subtitle and › (0.0.3).
//   icon    import | export | help | about | select (a list with ticks) | add (a +).
//   plain   no › at the end: the row does something here and does not open a screen (a + row).
//   label   the title.
//   detail  the subtitle.
//   style   added to the row's own style.

// Imports the subcomponents (views.md §0.0), as every component does, used or not.
window.mt || document.write(`<script src="${new URL("subcomponents/subcomponents.js", document.currentScript.src).href}"><\/script>`);

(() => {
  const css = `
mt-link-row{display:contents !important}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-link-row">${css}</style>`);

  const open = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6bb7d9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;
  const icons = {
    import: `${open}<path d="M12 3v12"></path><path d="M7 10l5 5 5-5"></path><path d="M4 21h16"></path></svg>`,
    export: `${open}<path d="M12 15V3"></path><path d="M7 8l5-5 5 5"></path><path d="M4 21h16"></path></svg>`,
    help: `${open}<circle cx="12" cy="12" r="9"></circle><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7"></path><path d="M12 17h.01"></path></svg>`,
    select: `${open}<path d="M3 6.5l2 2 3.5-4"></path><path d="M3 15.5l2 2 3.5-4"></path><path d="M12 7h9M12 16h9"></path></svg>`,
    add: `${open}<path d="M12 5v14M5 12h14"></path></svg>`,
    about: `${open}<circle cx="12" cy="12" r="9"></circle><path d="M12 11v6"></path><path d="M12 7h.01"></path></svg>`,
  };

  customElements.define("mt-link-row", class extends HTMLElement {
    static observedAttributes = ["icon", "label", "detail", "plain", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? ";" + this.getAttribute("style") : "";
      this.innerHTML = `<button style="display:flex;align-items:center;gap:16px;width:100%;min-height:72px;padding:8px 20px;box-sizing:border-box;background:none;border:0;text-align:left;color:inherit${more}">${icons[this.getAttribute("icon")] ?? ""}<div style="flex:1;min-width:0"><div style="font-size:18px;color:#f2f2f2">${this.getAttribute("label") ?? ""}</div><div style="margin-top:4px;font-size:14px;color:#9a9a9a">${this.getAttribute("detail") ?? ""}</div></div>${this.hasAttribute("plain") ? "" : mt.chevron}</button>`;
    }
  });
})();
