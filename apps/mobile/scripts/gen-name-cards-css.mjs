// Стилі іменних карток для апки: компілює name-cards.scss вебу в src/lib/name-cards-css.ts
// (WebView і expo-print не вміють scss). Запуск: node scripts/gen-name-cards-css.mjs
// Що згенерований файл не відстав від вебу, перевіряє name-cards-css.test.ts.
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { GENERATED, nameCardsCssModule } = require("./name-cards-css.cjs");

writeFileSync(GENERATED, nameCardsCssModule());
console.log(`✓ ${GENERATED}`);
