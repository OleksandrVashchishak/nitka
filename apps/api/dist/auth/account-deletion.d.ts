import { PrismaClient } from '@prisma/client';
export type AccountDeletionResult = {
    transferredTo: string | null;
    weddingDeleted: boolean;
    uploadUrls: string[];
};
export declare function deleteUserAccount(prisma: PrismaClient, userId: string): Promise<AccountDeletionResult>;
