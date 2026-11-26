// 0.0.7 Play button: ${mt.playButton({ playing: true })}
// The large button in the accent colour: Play (0.0.1), or Stop (0.0.2) while
// playing (UI-SPEC §2.2).
//   playing  Stop in place of Play.
//   accent   its colour (default #ff5722).
//   id       an id for the button, if the view needs one.
//   style    added to the button's own style, e.g. to place it.
mt.playButton = ({ playing = false, accent = "#ff5722", id, style = "" } = {}) =>
  `<button${id ? ` id='${id}'` : ""} aria-label="${playing ? "Stop" : "Play"}" style="width: 66px; height: 66px; border-radius: 14px; background: ${accent}; border: 0; color: #fff; display: flex; align-items: center; justify-content: center${style ? "; " + style : ""}">${playing ? mt.stopIcon : mt.playIcon}</button>`;
