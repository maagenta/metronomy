// 0.0.8 Switch: ${mt.switch({ on: true })}
// An on/off switch, as in the preference rows (0.5.7).
//   on     drawn on: blue track, dark thumb on the right. Off: grey, thumb on the left.
//   style  added to the switch's own style.
mt.switch = ({ on = false, style = "" } = {}) => {
  const more = style ? ";" + style : "";
  return on
    ? `<span style="flex-shrink:0;width:40px;height:22px;border-radius:11px;background:#6bb7d9;position:relative${more}"><span style="position:absolute;top:3px;right:3px;width:16px;height:16px;border-radius:50%;background:#1c1b1a"></span></span>`
    : `<span style="flex-shrink:0;width:40px;height:22px;border-radius:11px;background:#4a4845;position:relative${more}"><span style="position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#bdbdbd"></span></span>`;
};
