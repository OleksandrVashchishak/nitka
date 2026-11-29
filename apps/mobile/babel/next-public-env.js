// Веб-шари з apps/web/src/lib читають `process.env.NEXT_PUBLIC_API_URL`.
// Expo підставляє тільки `EXPO_PUBLIC_*`, тому в мобільній збірці переписуємо
// `process.env.NEXT_PUBLIC_<X>` на `process.env.EXPO_PUBLIC_<X>`, не чіпаючи веб.
const PREFIX = "NEXT_PUBLIC_";

module.exports = function nextPublicEnv({ types: t }) {
  return {
    name: "fata-next-public-env",
    visitor: {
      MemberExpression(nodePath) {
        const { node } = nodePath;
        const key = node.computed ? node.property.value : node.property.name;
        if (typeof key !== "string" || !key.startsWith(PREFIX)) return;
        if (!nodePath.get("object").matchesPattern("process.env")) return;
        const next = `EXPO_PUBLIC_${key.slice(PREFIX.length)}`;
        nodePath.replaceWith(
          t.memberExpression(t.memberExpression(t.identifier("process"), t.identifier("env")), t.identifier(next)),
        );
      },
    },
  };
};
