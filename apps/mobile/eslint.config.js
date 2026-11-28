// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", "android/*", "ios/*", ".expo/*"],
  },
  {
    rules: {
      // DEV-RULES §3: веб-only код у мобілку не тягнемо
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "react-dom", message: "react-dom у мобілці заборонено (DEV-RULES §3)." },
          ],
          patterns: [
            { group: ["next", "next/*"], message: "next/* у мобілці заборонено (DEV-RULES §3)." },
            {
              group: ["**/web/src/components/**", "**/web/src/app/**", "**/web/src/styles/**"],
              message: "З вебу імпортуємо тільки apps/web/src/lib (DEV-RULES §3).",
            },
          ],
        },
      ],
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
]);
