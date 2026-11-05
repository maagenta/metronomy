// 0.0.6 Icon button: ${mt.iconButton({ label: "Reset", icon: icons.reset })}
// A grey 48 × 48 button that holds an icon, as in the transport and action rows
// (UI-SPEC §2.2). 48 px is the smallest touch target the spec allows.
//   label  what the button does, read out by TalkBack.
//   icon   the icon's <svg>. Each component keeps its own icons.
//   style  added to the button's own style.
mt.iconButton = ({ label, icon, style = "" }) =>
  `<button aria-label="${label}" style="width: 48px; height: 48px; background: none; border: 0; color: #9a9a9a${style ? "; " + style : ""}">${icon}</button>`;
