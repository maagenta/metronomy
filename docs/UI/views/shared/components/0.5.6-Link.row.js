// 0.5.6 Link row: <mt-link-row icon="import" label="Import" detail="Load presets and setlists from a file"></mt-link-row>
// A row of the General tab that opens a screen: an icon, a title, a subtitle and › (0.0.3).
//   icon    import | export | help | about | select (a list with ticks) | add (a +) | guide (a book) |
//           feedback (an envelope) | privacy (a shield) | licences (a page) | code (</>) |
//           donate (a heart).
//   external the row opens the browser or another app: ↗ in place of › (5.3, 5.4).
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
    keyboard: `${open}<rect x="2" y="6" width="20" height="12" rx="2"></rect><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"></path></svg>`,
    help: `${open}<circle cx="12" cy="12" r="9"></circle><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7"></path><path d="M12 17h.01"></path></svg>`,
    select: `${open}<path d="M3 6.5l2 2 3.5-4"></path><path d="M3 15.5l2 2 3.5-4"></path><path d="M12 7h9M12 16h9"></path></svg>`,
    add: `${open}<path d="M12 5v14M5 12h14"></path></svg>`,
    about: `${open}<circle cx="12" cy="12" r="9"></circle><path d="M12 11v6"></path><path d="M12 7h.01"></path></svg>`,
    donate: `${open}<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"></path></svg>`,
    guide: `${open}<path d="M4 5.5C6.5 4 9.5 4 12 5.5v14C9.5 18 6.5 18 4 19.5z"></path><path d="M20 5.5C17.5 4 14.5 4 12 5.5v14c2.5-1.5 5.5-1.5 8 0z"></path></svg>`,
    feedback: `${open}<rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M3.5 6.5l8.5 6.5 8.5-6.5"></path></svg>`,
    privacy: `${open}<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"></path><path d="M9 12l2 2 4-4"></path></svg>`,
    licences: `${open}<path d="M6 3h9l4 4v14H6z"></path><path d="M14 3v5h5"></path><path d="M9 13h7M9 17h7"></path></svg>`,
    code: `${open}<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"></path></svg>`,
  };

  customElements.define("mt-link-row", class extends HTMLElement {
    static observedAttributes = ["icon", "label", "detail", "plain", "external", "style"];
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }
    render() {
      const more = this.getAttribute("style") ? ";" + this.getAttribute("style") : "";
      this.innerHTML = `<button style="display:flex;align-items:center;gap:16px;width:100%;min-height:72px;padding:8px 20px;box-sizing:border-box;background:none;border:0;text-align:left;color:inherit${more}">${icons[this.getAttribute("icon")] ?? ""}<div style="flex:1;min-width:0"><div style="font-size:18px;color:#f2f2f2">${this.getAttribute("label") ?? ""}</div><div style="margin-top:4px;font-size:14px;color:#9a9a9a">${this.getAttribute("detail") ?? ""}</div></div>${this.hasAttribute("plain") ? "" : this.hasAttribute("external") ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9a9a9a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Opens outside the app"><path d="M14 4h6v6M20 4l-9 9"></path><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"></path></svg>` : mt.chevron}</button>`;
    }
  });
})();
