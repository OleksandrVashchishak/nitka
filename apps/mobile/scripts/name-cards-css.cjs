// Спільне для gen-name-cards-css.mjs і тесту: компіляція scss вебу в TS-модуль.
const path = require("node:path");

const WEB = path.resolve(__dirname, "../../web");
const SCSS = path.join(WEB, "src/styles/seating/name-cards.scss");
// sass стоїть у вебі (у мобілці його немає) — беремо звідти.
const sass = require(require.resolve("sass", { paths: [WEB] }));

function nameCardsCssModule() {
  const { css } = sass.compile(SCSS, { style: "compressed" });
  return [
    "// Згенеровано scripts/gen-name-cards-css.mjs з apps/web/src/styles/seating/name-cards.scss — не правити руками.",
    `export const NAME_CARDS_CSS = ${JSON.stringify(css)};`,
    "",
  ].join("\n");
}

const GENERATED = path.resolve(__dirname, "../src/lib/name-cards-css.ts");

/** Що зараз лежить у згенерованому файлі (для тесту синхронізації). */
function generatedModule() {
  // На Windows git видає файл із CRLF, а генератор пише LF
  return require("node:fs").readFileSync(GENERATED, "utf8").replace(/\r\n/g, "\n");
}

module.exports = { GENERATED, nameCardsCssModule, generatedModule };
