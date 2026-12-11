"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DATE_TBD_LABEL = void 0;
exports.readDateUndecided = readDateUndecided;
exports.DATE_TBD_LABEL = 'Дату ще уточнимо';
async function readDateUndecided(prisma, weddingId) {
    try {
        const rows = await prisma.$queryRaw `SELECT date_undecided FROM weddings WHERE id = ${weddingId}`;
        return Boolean(rows[0]?.date_undecided);
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=wedding-date.js.map