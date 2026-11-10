// 0.0.11 Countdown: ${mt.countdown({ value: "4.4" })}
// What is left of the count-in, in the Pause button's place (0.4.3, 1.2.1, 1.2.2).
// The longer the text, the smaller the type, so it never takes more than the 48 px
// of the button.
//   value  beats left, as 3, or bars and beats left, as "4.4".
//   style  added to the countdown's own style.
mt.countdown = ({ value, style = "" }) => {
  const text = String(value);
  const size = { 1: 34, 2: 34, 3: 30, 4: 22 }[text.length] ?? 17;
  const [bar, beat] = text.split(".");
  const label = beat ? `Count-in, bar ${bar}, beat ${beat}` : `Count-in, ${text}`;
  return `<div role="timer" aria-label="${label}" style="width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; font-size: ${size}px; font-weight: 500; line-height: 1; white-space: nowrap; color: #ff5722; font-variant-numeric: tabular-nums${style ? "; " + style : ""}">${text}</div>`;
};
