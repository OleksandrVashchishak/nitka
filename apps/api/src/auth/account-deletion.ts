/**
 * Видалення акаунта (App Store 5.1.1(v), Google Play): акаунт і повʼязані дані зникають з бази.
 * Сторінка для користувачів — apps/web/src/app/delete-account (тексти мають збігатися з логікою тут).
 *
 * - Власник без партнера: весілля видаляється каскадом (гості, бюджет, чекліст, план дня,
 *   розсадка, сайт /w/[slug], запрошення, спільний доступ до плану дня, сповіщення),
 *   завантажені фото весілля — зі сховища.
 * - Власник з партнером: весілля і все планування (зокрема його підрядники, привʼязані до
 *   бюджету) переходять партнерові, він стає власником. Видаляються лише особисті дані.
 * - Партнер: прибирається його доступ і особисті дані, весілля лишається власникові.
 * - Особисті дані: акаунт (refresh-токен разом із ним — сесії недійсні), пристрої для пушів,
 *   сповіщення, нотатки адміна, активність, звернення в підтримку з цього email.
 */
import { Prisma, PrismaClient, WeddingMemberRole } from '@prisma/client';
import { collectUploadUrls } from '../uploads/upload-storage';

export type AccountDeletionResult = {
  /** Весілля передано партнерові (його id) */
  transferredTo: string | null;
  /** Весілля видалено повністю */
  weddingDeleted: boolean;
  /** URL файлів, які треба прибрати зі сховища після коміту */
  uploadUrls: string[];
};

type Tx = Prisma.TransactionClient;

async function weddingUploadUrls(tx: Tx, weddingId: string): Promise<string[]> {
  const wedding = await tx.wedding.findUnique({
    where: { id: weddingId },
    include: { website: true, invitation: true },
  });
  return wedding ? [...collectUploadUrls(wedding)] : [];
}

export async function deleteUserAccount(
  prisma: PrismaClient,
  userId: string,
): Promise<AccountDeletionResult> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true },
    });
    if (!user) throw new Error('USER_NOT_FOUND');

    const result: AccountDeletionResult = {
      transferredTo: null,
      weddingDeleted: false,
      uploadUrls: [],
    };

    const owned = await tx.wedding.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (owned) {
      const partner = await tx.weddingMember.findFirst({
        where: { weddingId: owned.id, userId: { not: userId } },
        orderBy: { createdAt: 'asc' },
        select: { userId: true },
      });
      // Wedding.userId унікальний: якщо в партнера раптом є своє весілля, передати не можемо.
      const partnerOwnsOther = partner
        ? await tx.wedding.findUnique({ where: { userId: partner.userId }, select: { id: true } })
        : null;

      if (partner && !partnerOwnsOther) {
        await tx.wedding.update({
          where: { id: owned.id },
          data: { userId: partner.userId },
        });
        await tx.weddingMember.update({
          where: { userId: partner.userId },
          data: { role: WeddingMemberRole.OWNER },
        });
        // Підрядники «в роботі» — частина планування (привʼязані до бюджету), лишаємо парі.
        await tx.externalVendor.updateMany({
          where: { userId },
          data: { userId: partner.userId },
        });
        // Невикористані запрошення партнера від колишнього власника більше не потрібні.
        await tx.weddingInvite.deleteMany({
          where: { weddingId: owned.id, acceptedAt: null },
        });
        result.transferredTo = partner.userId;
      } else {
        result.uploadUrls = await weddingUploadUrls(tx, owned.id);
        await tx.wedding.delete({ where: { id: owned.id } });
        result.weddingDeleted = true;
      }
    }

    // acceptedBy — рядок без FK: не лишаємо id видаленого користувача.
    await tx.weddingInvite.updateMany({
      where: { acceptedBy: userId },
      data: { acceptedBy: null },
    });
    await tx.contactMessage.deleteMany({
      where: { email: { equals: user.email, mode: 'insensitive' } },
    });

    // Решта — каскадом зі схеми (onDelete: Cascade / SetNull), див. account-deletion.spec.ts.
    await tx.user.delete({ where: { id: userId } });
    return result;
  });
}
