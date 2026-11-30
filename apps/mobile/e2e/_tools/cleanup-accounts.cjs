// Видаляє локальні акаунти, створені флоу реєстрації (e2e-reg-*@test.local).
// Через API не вийде: локально увімкнене підтвердження email, тож такий акаунт не може
// увійти, щоб викликати DELETE /api/auth/account. Робимо те саме, що й API (prisma.user.delete),
// тільки на локальній базі з apps/api/.env. Запуск: node apps/mobile/e2e/_tools/cleanup-accounts.cjs
const path = require("path");

const api = path.resolve(__dirname, "../../../api");
require(require.resolve("dotenv", { paths: [api] })).config({ path: path.join(api, ".env") });
const { PrismaClient } = require(require.resolve("@prisma/client", { paths: [api] }));

const prisma = new PrismaClient();
prisma.user
  .findMany({ where: { email: { startsWith: "e2e-reg-", endsWith: "@test.local" } }, select: { id: true, email: true } })
  .then(async (users) => {
    for (const user of users) await prisma.user.delete({ where: { id: user.id } });
    console.log("deleted:", users.map((user) => user.email).join(", ") || "none");
  })
  .finally(() => prisma.$disconnect());
