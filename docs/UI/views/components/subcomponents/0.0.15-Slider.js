// 0.0.15 Slider: ${mt.slider({ label: "Random bars percentage", value: 20, max: 100 })}
// A track with its thumb, filled up to the value. It fills the space it is given.
//   label  what the slider is, read by screen readers.
//   value  the value the thumb sits on (default min).
//   min    the lowest value (default 0).
//   max    the highest value (default 100).
//   color  the fill and the thumb (default blue, #6bb7d9).
//   style  added to the slider's own style.
mt.slider = ({ label, value, min = 0, max = 100, color = "#6bb7d9", style = "" }) => {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return `<div role="slider" aria-label="${label}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${value}" style="position: relative; height: 40px; flex: 1; min-width: 0${style ? "; " + style : ""}"><div style="position: absolute; left: 0; right: 0; top: 18px; height: 4px; border-radius: 2px; background: #5a5853"></div><div style="position: absolute; left: 0; width: ${pct}%; top: 18px; height: 4px; border-radius: 2px; background: ${color}"></div><div style="position: absolute; left: ${pct}%; top: 11px; width: 18px; height: 18px; margin-left: -9px; border-radius: 50%; background: ${color}"></div></div>`;
};
