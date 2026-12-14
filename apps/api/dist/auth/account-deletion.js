"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteUserAccount = deleteUserAccount;
const client_1 = require("@prisma/client");
const upload_storage_1 = require("../uploads/upload-storage");
async function weddingUploadUrls(tx, weddingId) {
    const wedding = await tx.wedding.findUnique({
        where: { id: weddingId },
        include: { website: true, invitation: true },
    });
    return wedding ? [...(0, upload_storage_1.collectUploadUrls)(wedding)] : [];
}
async function deleteUserAccount(prisma, userId) {
    return prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true },
        });
        if (!user)
            throw new Error('USER_NOT_FOUND');
        const result = {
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
                    data: { role: client_1.WeddingMemberRole.OWNER },
                });
                await tx.externalVendor.updateMany({
                    where: { userId },
                    data: { userId: partner.userId },
                });
                await tx.weddingInvite.deleteMany({
                    where: { weddingId: owned.id, acceptedAt: null },
                });
                result.transferredTo = partner.userId;
            }
            else {
                result.uploadUrls = await weddingUploadUrls(tx, owned.id);
                await tx.wedding.delete({ where: { id: owned.id } });
                result.weddingDeleted = true;
            }
        }
        await tx.weddingInvite.updateMany({
            where: { acceptedBy: userId },
            data: { acceptedBy: null },
        });
        await tx.contactMessage.deleteMany({
            where: { email: { equals: user.email, mode: 'insensitive' } },
        });
        await tx.user.delete({ where: { id: userId } });
        return result;
    });
}
//# sourceMappingURL=account-deletion.js.map