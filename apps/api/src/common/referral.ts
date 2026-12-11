import { Prisma } from '@prisma/client';

import type { PrismaService } from '../prisma/prisma.service';

/**
 * Відповіді на «Як ви дізналися про нас?» в онбордингу реєстрації (веб і апка показують той самий список).
 * Зберігаються як є — це й підписи в статистиці адмінки.
 */
export const REFERRAL_SOURCES = [
  'Google',
  'Instagram',
  'TikTok',
  'Facebook',
  'YouTube',
  'Порадили друзі або знайомі',
  'Інше',
  "Не пам'ятаю",
] as const;

// Колонку weddings.referral_source додає ensure-schema; Prisma-клієнт vendored, тому сирий SQL.

export async function writeReferralSource(
  prisma: PrismaService,
  weddingId: string,
  source: string,
): Promise<void> {
  try {
    await prisma.$executeRaw`
      UPDATE weddings SET referral_source = ${source} WHERE id = ${weddingId}
    `;
  } catch {
    /* колонки може не бути, поки не відпрацював ensure-schema */
  }
}

export async function readReferralSource(
  prisma: PrismaService,
  weddingId: string,
): Promise<string | null> {
  try {
    const rows = await prisma.$queryRaw<Array<{ referral_source: string | null }>>`
      SELECT referral_source FROM weddings WHERE id = ${weddingId}
    `;
    return rows[0]?.referral_source ?? null;
  } catch {
    return null;
  }
}

/** Скільки пар обрали кожну відповідь; без відповіді — source null. */
export async function countReferralSources(
  prisma: PrismaService,
): Promise<Array<{ source: string | null; count: number }>> {
  try {
    const rows = await prisma.$queryRaw<Array<{ source: string | null; count: bigint }>>`
      SELECT referral_source AS source, COUNT(*) AS count
      FROM weddings
      GROUP BY referral_source
      ORDER BY COUNT(*) DESC
    `;
    return rows.map((row) => ({ source: row.source, count: Number(row.count) }));
  } catch {
    return [];
  }
}

/** id весіль з цією відповіддю — для фільтра списку користувачів. */
export async function weddingIdsWithReferral(
  prisma: PrismaService,
  source: string,
): Promise<string[]> {
  try {
    const rows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM weddings WHERE referral_source = ${source}
    `;
    return rows.map((row) => row.id);
  } catch {
    return [];
  }
}

/** Відповіді для кількох весіль одним запитом (сторінка списку користувачів). */
export async function referralSourcesFor(
  prisma: PrismaService,
  weddingIds: string[],
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (weddingIds.length === 0) return result;
  try {
    const rows = await prisma.$queryRaw<Array<{ id: string; referral_source: string | null }>>`
      SELECT id, referral_source FROM weddings WHERE id IN (${Prisma.join(weddingIds)})
    `;
    for (const row of rows) {
      if (row.referral_source) result.set(row.id, row.referral_source);
    }
  } catch {
    /* колонки може не бути, поки не відпрацював ensure-schema */
  }
  return result;
}
