// Стилі іменних карток в апці мають збігатися з name-cards.scss вебу.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { nameCardsCssModule, generatedModule } = require("../../scripts/name-cards-css.cjs");

test("name-cards-css.ts згенеровано з актуального name-cards.scss", () => {
  // Якщо впало — node scripts/gen-name-cards-css.mjs
  expect(generatedModule() === nameCardsCssModule()).toBe(true);
});
