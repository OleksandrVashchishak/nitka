import type { PrismaService } from '../prisma/prisma.service';

/** Підпис замість дати, поки пара її не обрала (сайт-запрошення, запрошення). */
export const DATE_TBD_LABEL = 'Дату ще уточнимо';

/** Дату ще не обрали: у wedding.date — тимчасова дата на рік уперед. */
export async function readDateUndecided(
  prisma: PrismaService,
  weddingId: string,
): Promise<boolean> {
  try {
    const rows = await prisma.$queryRaw<
      Array<{ date_undecided: boolean | null }>
    >`SELECT date_undecided FROM weddings WHERE id = ${weddingId}`;
    return Boolean(rows[0]?.date_undecided);
  } catch {
    return false; // колонки може не бути, поки не відпрацював ensure-schema
  }
}
