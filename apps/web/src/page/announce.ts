// What the screen reader is told while playing (ADR-0053 item 11): what changes, never the beat.
// Politely, through an aria-live region; changes close together announce only the last.

let region: HTMLElement | null = null;
let timer = 0;

function ensure(): HTMLElement {
  if (region) return region;
  region = document.createElement("div");
  region.setAttribute("aria-live", "polite");
  region.setAttribute("aria-atomic", "true");
  region.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap";
  document.body.append(region);
  return region;
}

export function announce(text: string) {
  const r = ensure();
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    r.textContent = "";
    requestAnimationFrame(() => { r.textContent = text; });
  }, 350);
}
