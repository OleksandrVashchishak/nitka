import type { PrismaService } from '../prisma/prisma.service';
export declare const REFERRAL_SOURCES: readonly ["Google", "Instagram", "TikTok", "Facebook", "YouTube", "Порадили друзі або знайомі", "Інше", "Не пам'ятаю"];
export declare function writeReferralSource(prisma: PrismaService, weddingId: string, source: string): Promise<void>;
export declare function readReferralSource(prisma: PrismaService, weddingId: string): Promise<string | null>;
export declare function countReferralSources(prisma: PrismaService): Promise<Array<{
    source: string | null;
    count: number;
}>>;
export declare function weddingIdsWithReferral(prisma: PrismaService, source: string): Promise<string[]>;
export declare function referralSourcesFor(prisma: PrismaService, weddingIds: string[]): Promise<Map<string, string>>;
