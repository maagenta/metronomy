// 0.0.9 Rubik font
// Declares the Rubik typeface (assets/Rubik-*.ttf), upright and italic, once for
// the page. CSS: nothing calls it. A page writes in it with font-family 'Rubik'
// on its outer box, and every component inherits it.
(() => {
  // Font paths relative to this script, so it works from any page.
  const upright = new URL("../../assets/Rubik-VariableFont_wght.ttf", document.currentScript.src).href;
  const italic = new URL("../../assets/Rubik-Italic-VariableFont_wght.ttf", document.currentScript.src).href;
  const css = `
@font-face{font-family:'Rubik';src:url('${upright}') format('truetype');font-weight:300 900;font-style:normal;font-display:swap}
@font-face{font-family:'Rubik';src:url('${italic}') format('truetype');font-weight:300 900;font-style:italic;font-display:swap}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-subcomponent="rubik-font">${css}</style>`);
})();
