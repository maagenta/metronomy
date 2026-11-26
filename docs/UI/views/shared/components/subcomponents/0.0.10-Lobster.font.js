// 0.0.10 Lobster font
// Declares the Lobster typeface (assets/lobster.otf) once for the page. CSS: the
// components do not call it, they only write in it, with font-family 'Lobster',
// as Tempo marking (0.3.3) and Group header (0.5.2) do.
(() => {
  // Font path relative to this script, so it works from any page.
  const lobster = new URL("../../assets/lobster.otf", document.currentScript.src).href;
  const css = `
@font-face{font-family:'Lobster';src:url('${lobster}') format('opentype');font-weight:400;font-style:normal;font-display:swap}
`;
  document.head.insertAdjacentHTML("beforeend", `<style data-subcomponent="lobster-font">${css}</style>`);
})();
