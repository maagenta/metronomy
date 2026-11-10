// 0.0.13 Segmented buttons: ${mt.segmentedButtons({ label: "Unit", options: ["Bars", "Beats"], selected: "Bars" })}
// Options of which one is always chosen, side by side; the chosen one is filled.
//   label     what is being chosen, read by screen readers.
//   options   the options, in order.
//   selected  the chosen option.
//   style     added to the group's own style.
mt.segmentedButtons = ({ label, options, selected, style = "" }) =>
  `<div role="radiogroup" aria-label="${label}" style="display: grid; grid-template-columns: repeat(${options.length}, 1fr); height: 48px; box-sizing: border-box; border: 1px solid #5a5853; border-radius: 24px; overflow: hidden${style ? "; " + style : ""}">${options.map((option, i) => {
    const on = option === selected;
    return `<button role="radio" aria-checked="${on}" style="padding: 0; border: 0; ${i ? "border-left: 1px solid #5a5853; " : ""}background: ${on ? "#6bb7d9" : "transparent"}; color: ${on ? "#1c1b1a" : "#e6e6e6"}; font-size: 15px">${option}</button>`;
  }).join("")}</div>`;
