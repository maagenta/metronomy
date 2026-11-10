// 0.0.12 Number field: ${mt.numberField({ label: "Count-in length", value: 1 })}
// A field for a number or a time, opening the number keyboard.
//   label   what the number is, read by screen readers.
//   value   what the field shows: a number, or a time as 00:00.
//   style   added to the field's own style.
mt.numberField = ({ label, value, style = "" }) =>
  `<label style="width: 78px; height: 48px; box-sizing: border-box; border: 1px solid #5a5853; border-radius: 4px; display: flex; align-items: center; justify-content: center; padding: 0 8px; flex-shrink: 0${style ? "; " + style : ""}"><input type="text" inputmode="numeric" value="${value}" aria-label="${label}" style="flex: 1; min-width: 0; width: 100%; padding: 0; background: none; border: 0; outline: none; color: #f2f2f2; font: inherit; font-size: 20px; text-align: center"></label>`;
