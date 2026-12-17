// Metro для apps/mobile + спільний код з вебом (PLAN.md, крок 0.4; DEV-RULES §3).
//
// - `@/lib/<name>` шукається спершу в apps/mobile/src/lib, потім в apps/web/src/lib.
//   Так веб-шари (`guests-api.ts`…) отримують мобільний `client-api`, а решта
//   чистої логіки береться з вебу без копіювання.
// - Пакети (react, zustand…), які імпортують веб-файли, беруться з
//   apps/mobile/node_modules, щоб не підтягнути другу копію React з apps/web/node_modules.
// - Імпорт веб-only коду (react-dom, next/*, компоненти/сторінки/стилі вебу)
//   зупиняє збірку з помилкою.
const fs = require("fs");
const path = require("path");
// getSentryExpoConfig = getDefaultConfig від Expo + debug ID для source maps Sentry
const { getSentryExpoConfig } = require("@sentry/react-native/metro");

const projectRoot = __dirname;
const mobileSrc = path.join(projectRoot, "src");
const mobileLib = path.join(mobileSrc, "lib");
const webSrc = path.resolve(projectRoot, "../web/src");
const webLib = path.join(webSrc, "lib");

const SOURCE_EXTS = [".ts", ".tsx", "/index.ts", "/index.tsx"];
const FORBIDDEN = [/^react-dom(\/|$)/, /^next(\/|$)/];

function exists(base) {
  return SOURCE_EXTS.some((ext) => fs.existsSync(base + ext));
}

function isInside(file, dir) {
  const rel = path.relative(dir, file);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function forbidden(moduleName, origin) {
  return new Error(
    `[fata mobile] Заборонений імпорт "${moduleName}" у ${path.relative(projectRoot, origin)}. ` +
      "З вебу можна брати тільки apps/web/src/lib без DOM/Next (docs/mobileApp/DEV-RULES.md §3).",
  );
}

const config = getSentryExpoConfig(projectRoot);

config.watchFolders = [webLib];
// Пакети з веб-файлів резолвимо так, ніби їх імпортує мобільний файл
// (див. нижче). disableHierarchicalLookup не підходить: ламає вкладені
// пакети Expo (node_modules/expo/node_modules/@expo/metro-runtime).
const MOBILE_ORIGIN = path.join(mobileSrc, "app", "_layout.tsx");

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const origin = context.originModulePath;
  const fromWeb = isInside(origin, webSrc);
  const fromOurCode = fromWeb || isInside(origin, mobileSrc);

  if (fromOurCode && FORBIDDEN.some((re) => re.test(moduleName))) {
    throw forbidden(moduleName, origin);
  }

  if (fromOurCode && moduleName.startsWith("@/lib/")) {
    const name = moduleName.slice("@/lib/".length);
    const mobileCandidate = path.join(mobileLib, name);
    const target = exists(mobileCandidate) ? mobileCandidate : path.join(webLib, name);
    return context.resolveRequest(context, target, platform);
  }

  // У веб-файлах `@/...` поза lib — це компоненти, сторінки, стилі, хуки вебу.
  if (fromWeb && moduleName.startsWith("@/")) {
    throw forbidden(moduleName, origin);
  }

  // Пакет (не відносний шлях) з веб-файлу → беремо з apps/mobile/node_modules,
  // інакше підтягнеться друга копія react/zustand з apps/web/node_modules.
  if (fromWeb && !moduleName.startsWith(".") && !path.isAbsolute(moduleName)) {
    return context.resolveRequest({ ...context, originModulePath: MOBILE_ORIGIN }, moduleName, platform);
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
