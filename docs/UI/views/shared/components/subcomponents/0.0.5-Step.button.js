// 0.0.5 Step button: ${mt.stepButton({ label: "-1" })}
// One of the -1 / +1 / -5 / +5 buttons beside the BPM readout (UI-SPEC §2.2, TP-4).
// A blue tint with no border; the sign is drawn smaller than the number, and a
// "-" is shown as the true minus sign "−" so it is as wide as the "+".
//   label  the text on the button: a sign then the step, such as "-1" or "+5". A screen reader
//          says "Tempo down 1" or "Tempo up 5".
//   style  added to the button's own style.
mt.stepButton = ({ label, style = "" }) => {
  const sign = label[0] === "-" || label[0] === "−" ? "−" : label[0] === "+" ? "+" : "";
  const step = sign ? label.slice(1) : label;
  const name = sign ? `Tempo ${sign === "+" ? "up" : "down"} ${step}` : label;
  return `<button aria-label="${name}" style="height: 48px; display: inline-flex; align-items: center; justify-content: center; gap: 1px; background: rgba(107,183,217,.14); border: none; border-radius: 12px; color: #6bb7d9; font-size: 22px; font-weight: 500${style ? "; " + style : ""}">${sign ? `<span style="font-size: 14px">${sign}</span>` : ""}${step}</button>`;
};
