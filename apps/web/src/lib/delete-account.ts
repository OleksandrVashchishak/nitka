// Тексти видалення акаунта — спільні для вебу (settings-delete-account-modal) і апки
// (delete-account-sheet). Логіка — apps/api/src/auth/account-deletion.ts, публічна сторінка — /delete-account.

type WeddingLike = {
  myRole?: "OWNER" | "PARTNER";
  members?: ReadonlyArray<{ role: "OWNER" | "PARTNER" }>;
} | null | undefined;

export type DeleteAccountCase = "no-wedding" | "owner" | "owner-with-partner" | "partner";

export function deleteAccountCase(wedding: WeddingLike): DeleteAccountCase {
  if (!wedding) return "no-wedding";
  if (wedding.myRole === "PARTNER") return "partner";
  const hasPartner = wedding.members?.some((member) => member.role === "PARTNER") ?? false;
  return hasPartner ? "owner-with-partner" : "owner";
}

const IRREVERSIBLE = "Це назавжди: відновити акаунт і дані не вийде.";

export function deleteAccountDescription(wedding: WeddingLike): string {
  switch (deleteAccountCase(wedding)) {
    case "owner":
      return `Ми видалимо ваш акаунт і весілля з усіма даними: гостями, бюджетом, чеклістом, підрядниками, розсадкою, планом дня, сайтом-запрошенням і фото. ${IRREVERSIBLE}`;
    case "owner-with-partner":
      return `Ми видалимо ваш акаунт і особисті дані. Весілля з гостями, бюджетом і планом перейде партнерові — він стане власником. ${IRREVERSIBLE}`;
    case "partner":
      return `Ми видалимо ваш акаунт, особисті дані і доступ до весілля. Саме весілля лишиться в партнера. ${IRREVERSIBLE}`;
    default:
      return `Ми видалимо ваш акаунт і всі повʼязані з ним дані. ${IRREVERSIBLE}`;
  }
}

/** Короткий текст у блоці «Видалення акаунта» на екрані безпеки. */
export const DELETE_ACCOUNT_SUMMARY =
  "Акаунт і повʼязані з ним дані буде видалено назавжди, без можливості відновлення.";

/** Публічна сторінка з поясненням (Google Play вимагає окремий URL). */
export const DELETE_ACCOUNT_PATH = "/delete-account";
