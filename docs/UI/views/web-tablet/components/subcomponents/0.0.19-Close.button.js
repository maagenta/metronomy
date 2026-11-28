// 0.0.19 Close button: ${mt.closeButton()}
// The small round × at the top right of a window (0.9.2): a click closes it, as Esc and a click on
// the scrim do. Grey, a shade lighter with a round background under the mouse.
//   label  what it closes, read by screen readers and shown as the tooltip (default "Close").
//   style  added to the button's own style.
(() => {
  document.head.insertAdjacentHTML("beforeend", `<style data-subcomponent="close-button">
.mt-close:hover{background:#3a3936 !important;color:#f2f2f2 !important}
</style>`);
  mt.closeButton = ({ label = "Close", style = "" } = {}) =>
    `<button class="mt-close" aria-label="${label}" title="${label}" style="flex-shrink: 0; width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; background: none; color: #bdbdbd; display: flex; align-items: center; justify-content: center${style ? "; " + style : ""}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>`;
})();
