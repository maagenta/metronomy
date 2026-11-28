// 0.0.6 Icon button: ${mt.iconButton({ label: "Reset", icon: icons.reset, name: "Reset" })}
// A grey 48 × 48 button that holds an icon, as in the screen header (UI-SPEC §2.2). 48 px is
// the smallest touch target the spec allows. With a name, as in the transport and action rows,
// the name is written under the icon: the button is then 64 × 56, its icon in a 40 px box so
// every name sits on the same line whatever the icon's size, and both are a lighter grey.
//   label  what the button does, read out by TalkBack.
//   icon   the icon's <svg>. Each component keeps its own icons.
//   name   the word under the icon, e.g. "Reset". It names what the button does now, so it
//          changes with the button: "Timer", then "Pause" while playing, "Resume" while paused.
//   style  added to the button's own style; a colour there greys the icon and the name alike.
mt.iconButton = ({ label, icon, name, style = "" }) => name == null
  ? `<button aria-label="${label}" style="width: 48px; height: 48px; background: none; border: 0; color: #9a9a9a${style ? "; " + style : ""}">${icon}</button>`
  : `<button aria-label="${label}" style="width: 64px; height: 56px; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; background: none; border: 0; color: #b8b8b8${style ? "; " + style : ""}"><span style="width: 40px; height: 40px; display: flex; align-items: center; justify-content: center">${icon}</span><span style="font-size: 11px; line-height: 12px; opacity: 0.92">${name}</span></button>`;
