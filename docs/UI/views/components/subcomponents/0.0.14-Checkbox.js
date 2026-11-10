// 0.0.14 Checkbox: ${mt.checkbox({ on: true })}
// A square that is ticked or not. The row around it holds the name.
//   on  ticked.
mt.checkbox = ({ on = false }) =>
  `<span aria-hidden="true" style="width: 22px; height: 22px; box-sizing: border-box; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 3px; ${on ? "background: #6bb7d9" : "border: 2px solid #9a9a9a"}">${on ? `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#1c1b1a" stroke-width="2.2"><path d="M3 8.5l3.2 3.2L13 4.8"></path></svg>` : ""}</span>`;
