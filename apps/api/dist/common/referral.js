"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REFERRAL_SOURCES = void 0;
exports.writeReferralSource = writeReferralSource;
exports.readReferralSource = readReferralSource;
exports.countReferralSources = countReferralSources;
exports.weddingIdsWithReferral = weddingIdsWithReferral;
exports.referralSourcesFor = referralSourcesFor;
const client_1 = require("@prisma/client");
exports.REFERRAL_SOURCES = [
    'Google',
    'Instagram',
    'TikTok',
    'Facebook',
    'YouTube',
    'Порадили друзі або знайомі',
    'Інше',
    "Не пам'ятаю",
];
async function writeReferralSource(prisma, weddingId, source) {
    try {
        await prisma.$executeRaw `
      UPDATE weddings SET referral_source = ${source} WHERE id = ${weddingId}
    `;
    }
    catch {
    }
}
async function readReferralSource(prisma, weddingId) {
    try {
        const rows = await prisma.$queryRaw `
      SELECT referral_source FROM weddings WHERE id = ${weddingId}
    `;
        return rows[0]?.referral_source ?? null;
    }
    catch {
        return null;
    }
}
async function countReferralSources(prisma) {
    try {
        const rows = await prisma.$queryRaw `
      SELECT referral_source AS source, COUNT(*) AS count
      FROM weddings
      GROUP BY referral_source
      ORDER BY COUNT(*) DESC
    `;
        return rows.map((row) => ({ source: row.source, count: Number(row.count) }));
    }
    catch {
        return [];
    }
}
async function weddingIdsWithReferral(prisma, source) {
    try {
        const rows = await prisma.$queryRaw `
      SELECT id FROM weddings WHERE referral_source = ${source}
    `;
        return rows.map((row) => row.id);
    }
    catch {
        return [];
    }
}
async function referralSourcesFor(prisma, weddingIds) {
    const result = new Map();
    if (weddingIds.length === 0)
        return result;
    try {
        const rows = await prisma.$queryRaw `
      SELECT id, referral_source FROM weddings WHERE id IN (${client_1.Prisma.join(weddingIds)})
    `;
        for (const row of rows) {
            if (row.referral_source)
                result.set(row.id, row.referral_source);
        }
    }
    catch {
    }
    return result;
}
//# sourceMappingURL=referral.js.map