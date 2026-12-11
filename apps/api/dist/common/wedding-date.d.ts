import type { PrismaService } from '../prisma/prisma.service';
export declare const DATE_TBD_LABEL = "\u0414\u0430\u0442\u0443 \u0449\u0435 \u0443\u0442\u043E\u0447\u043D\u0438\u043C\u043E";
export declare function readDateUndecided(prisma: PrismaService, weddingId: string): Promise<boolean>;
