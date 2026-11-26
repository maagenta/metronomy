// 0.0.5 Step button: ${mt.stepButton({ label: "-1" })}
// One of the -1 / +1 / -5 / +5 buttons beside the BPM readout (UI-SPEC §2.2, TP-4).
//   label  the text on the button.
//   style  added to the button's own style.
mt.stepButton = ({ label, style = "" }) =>
  `<button style="height: 48px; background: none; border: 1.5px solid #bbb; border-radius: 4px; color: #6bb7d9; font-size: 22px${style ? "; " + style : ""}">${label}</button>`;
