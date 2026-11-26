// 0.0.16 Dropdown: ${mt.dropdown({ label: "Beats per bar", options: [1, 2, 3, 4], selected: 4 })}
// The chosen value, drawn as the stats row draws its numbers. A tap on it opens the list of
// options, laid out as a two-dimensional grid of four columns (4 x 4 for 1 to 16); a tap on an
// option chooses it, shows it and closes the list. Opening one list closes the others. A list
// that would cross an edge of the screen shrinks to fit, and scrolls along each axis it lost.
//   label     what is being chosen, read by screen readers.
//   options   the options, in order.
//   selected  the chosen option (default the first).
//   style     added to the button's own style.
document.head.insertAdjacentHTML("beforeend", `<style data-component="mt-dropdown">
[role=listbox]::-webkit-scrollbar{width:6px;height:6px}
[role=listbox]::-webkit-scrollbar-thumb{background:#9a9a9a;border-radius:3px}
[role=listbox]::-webkit-scrollbar-track,[role=listbox]::-webkit-scrollbar-corner{background:transparent}
@supports not selector(::-webkit-scrollbar){[role=listbox]{scrollbar-width:thin;scrollbar-color:#9a9a9a transparent}}
</style>`);

mt.dropdown = ({ label, options, selected = options[0], style = "" }) => {
  // Opens or closes the list under the button.
  const toggle = "document.querySelectorAll('[role=listbox]').forEach(u=>{if(u!==this.nextElementSibling){u.style.display='none';u.previousElementSibling.setAttribute('aria-expanded','false')}});const l=this.nextElementSibling;const open=l.style.display!=='none';l.style.display=open?'none':'grid';this.setAttribute('aria-expanded',!open);if(!open)mt.dropdown.fit(l)";
  // Chooses an option: it shows in the button, is marked as chosen, and the list closes.
  const choose = "const u=this.parentElement;const b=u.previousElementSibling;b.textContent=this.textContent;u.style.display='none';b.setAttribute('aria-expanded','false');u.querySelectorAll('li').forEach(x=>{const on=x===this;x.setAttribute('aria-selected',on);x.style.color=on?'#6bb7d9':'#f2f2f2';x.style.border=on?'1px solid #6bb7d9':'1px solid transparent'})";
  const items = options.map(o => `<li role="option" aria-selected="${o === selected}" onclick="${choose}" style="box-sizing: border-box; padding: 8px 0; text-align: center; font-size: 18px; border-radius: 8px; border: 1px solid ${o === selected ? "#6bb7d9" : "transparent"}; color: ${o === selected ? "#6bb7d9" : "#f2f2f2"}; cursor: pointer">${o}</li>`).join("");
  return `<div style="position: relative; display: flex; justify-content: center"><button aria-haspopup="listbox" aria-expanded="false" aria-label="${label}" onclick="${toggle}" style="padding: 0; background: none; border: 0; color: #f2f2f2; font: inherit; font-size: 30px; margin-top: 10px; text-box: trim-end cap alphabetic; cursor: pointer${style ? "; " + style : ""}">${selected}</button><ul role="listbox" aria-label="${label}" style="display: none; position: absolute; top: 46px; left: 0; box-sizing: border-box; width: ${mt.dropdown.width}px; overflow: auto; grid-template-columns: repeat(4, 41px); gap: 0 4px; margin: 0; padding: 6px; list-style: none; background: #2f2e2c; border: 1px solid #5a5853; border-radius: 4px; z-index: 5">${items}</ul></div>`;
};

// Shrinks an open list to what the screen shows: the browser window, cut by every ancestor that
// clips, such as the phone frame. The list keeps its own position wherever that still fits.
mt.dropdown.width = 190;
mt.dropdown.fit = list => {
  const margin = 8; // the gap kept from an edge the list would cross
  const smallest = 48; // never smaller than one option
  // Back to the list's full size and own position, to measure it.
  list.style.removeProperty("transform");
  list.style.removeProperty("max-height");
  list.style.setProperty("left", "0");
  list.style.width = `${mt.dropdown.width}px`;

  const screen = { left: 0, top: 0, right: document.documentElement.clientWidth, bottom: document.documentElement.clientHeight };
  for (let el = list.parentElement; el && el !== document.body; el = el.parentElement) {
    if (getComputedStyle(el).overflow === "visible") continue;
    const r = el.getBoundingClientRect();
    screen.left = Math.max(screen.left, r.left);
    screen.top = Math.max(screen.top, r.top);
    screen.right = Math.min(screen.right, r.right);
    screen.bottom = Math.min(screen.bottom, r.bottom);
  }

  const r = list.getBoundingClientRect();
  if (r.left < screen.left || r.right > screen.right) {
    const left = Math.max(r.left, screen.left + margin);
    const right = Math.min(r.right, screen.right - margin);
    // Important, as a mock's own stylesheet may place the list with !important (2.2 centres it).
    list.style.setProperty("transform", "none", "important");
    list.style.setProperty("left", `${left - list.parentElement.getBoundingClientRect().left}px`, "important");
    list.style.width = `${Math.max(smallest, right - left)}px`;
  }

  // Measured after the width, as a horizontal scrollbar can add to the height.
  const { top, bottom } = list.getBoundingClientRect();
  if (bottom > screen.bottom) list.style.maxHeight = `${Math.max(smallest, screen.bottom - margin - top)}px`;
};

// A list left open follows the window as it resizes.
addEventListener("resize", () => document.querySelectorAll("[role=listbox]").forEach(l => { if (l.style.display !== "none") mt.dropdown.fit(l); }));
