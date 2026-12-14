/**
 * Видалення акаунта: схема (каскади), пошук файлів, і — якщо є локальний Postgres
 * з apps/api/.env — справжнє видалення трьох сценаріїв. Без бази інтеграційна частина пропускається.
 * Запуск: `npm test` в apps/api.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import {
  cloudinaryPublicId,
  collectUploadUrls,
  localUploadFilename,
} from '../uploads/upload-storage';

const SCHEMA = readFileSync(join(__dirname, '../../prisma/schema.prisma'), 'utf8');

type Relation = { model: string; field: string; target: string; optional: boolean; onDelete: string | null };

function schemaRelations(): Relation[] {
  const out: Relation[] = [];
  for (const block of SCHEMA.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)) {
    for (const line of block[2].split('\n')) {
      const m = /^\s*(\w+)\s+(\w+)(\?)?\s+@relation\(([^)]*fields:[^)]*)\)/.exec(line);
      if (!m) continue;
      out.push({
        model: block[1],
        field: m[1],
        target: m[2],
        optional: Boolean(m[3]),
        onDelete: /onDelete:\s*(\w+)/.exec(m[4])?.[1] ?? null,
      });
    }
  }
  return out;
}

describe('схема: видалення User нічого не лишає і не падає на FK', () => {
  const relations = schemaRelations();

  it('знайдено звʼязки', () => {
    assert.ok(relations.length > 10);
  });

  it('кожен звʼязок на User / Wedding — Cascade або SetNull (лише для необовʼязкових)', () => {
    for (const r of relations.filter((x) => x.target === 'User' || x.target === 'Wedding')) {
      const ok = r.onDelete === 'Cascade' || (r.onDelete === 'SetNull' && r.optional);
      assert.ok(ok, `${r.model}.${r.field} → ${r.target}: onDelete ${r.onDelete}`);
    }
  });

  it('дочірні таблиці весілля теж каскадні (крім довідника тем блогу)', () => {
    for (const r of relations) {
      if (r.model === 'ContentPost' && r.target === 'ContentTopic') continue;
      assert.ok(r.onDelete, `${r.model}.${r.field}: onDelete не задано`);
    }
  });

  it('SetNull лишається лише там, де дані належать іншим (статті блогу, доступ до чужого плану дня)', () => {
    const setNull = relations
      .filter((r) => r.target === 'User' && r.onDelete === 'SetNull')
      .map((r) => `${r.model}.${r.field}`)
      .sort();
    assert.deepEqual(setNull, ['ContentPost.author', 'DayPlanShareGrant.user']);
  });
});

describe('файли: пошук URL завантажень', () => {
  it('збирає Cloudinary і локальні URL з вкладеного JSON і HTML', () => {
    const urls = collectUploadUrls({
      couplePhotoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/fata/uploads/a.jpg',
      content: {
        hero: { image: 'http://localhost:3001/api/uploads/files/1-x.png' },
        text: '<p><img src="https://res.cloudinary.com/demo/image/upload/v2/fata/uploads/b.webp"></p>',
        list: ['https://example.com/foreign.jpg', null, 3],
      },
    });
    assert.deepEqual([...urls].sort(), [
      'http://localhost:3001/api/uploads/files/1-x.png',
      'https://res.cloudinary.com/demo/image/upload/v1/fata/uploads/a.jpg',
      'https://res.cloudinary.com/demo/image/upload/v2/fata/uploads/b.webp',
    ]);
  });

  it('локальне імʼя файлу', () => {
    assert.equal(localUploadFilename('https://api.fata.studio/api/uploads/files/17-ab.jpg?x=1'), '17-ab.jpg');
    assert.equal(localUploadFilename('https://example.com/a.jpg'), null);
  });

  it('public_id Cloudinary лише свого акаунта й папки', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/v1712/fata/uploads/abc123.jpg';
    assert.equal(cloudinaryPublicId(url, 'demo', 'fata/uploads'), 'fata/uploads/abc123');
    assert.equal(
      cloudinaryPublicId('https://res.cloudinary.com/demo/image/upload/w_400,c_fill/v1/fata/uploads/x.png', 'demo', 'fata/uploads'),
      'fata/uploads/x',
    );
    assert.equal(cloudinaryPublicId(url, 'other', 'fata/uploads'), null);
    assert.equal(cloudinaryPublicId(url, 'demo', 'blog/covers'), null);
    assert.equal(
      cloudinaryPublicId('https://res.cloudinary.com/demo/image/upload/v1/notfata/uploads/x.png', 'demo', 'fata/uploads'),
      null,
    );
  });
});

// --- інтеграція з базою ---------------------------------------------------------------

type Prisma = import('@prisma/client').PrismaClient;

async function connect(): Promise<Prisma | null> {
  try {
    require('dotenv').config({ path: join(__dirname, '../../.env') });
  } catch {
    /* dotenv необовʼязковий */
  }
  if (!process.env.DATABASE_URL) return null;
  const { PrismaClient } = require('@prisma/client') as typeof import('@prisma/client');
  const prisma = new PrismaClient();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return prisma;
  } catch {
    await prisma.$disconnect().catch(() => undefined);
    return null;
  }
}

const TAG = `acctdel-${Date.now()}`;
const email = (who: string) => `${TAG}-${who}@test.local`;

async function makeUser(prisma: Prisma, who: string) {
  return prisma.user.create({
    data: { email: email(who), password: 'x', name: who },
  });
}

/** Весілля з усім, що буває: гості, бюджет+підрядник, задачі, сайт, запрошення, план дня, сповіщення. */
async function makeFullWedding(prisma: Prisma, ownerId: string) {
  const wedding = await prisma.wedding.create({
    data: {
      userId: ownerId,
      date: new Date('2027-06-01'),
      city: 'Київ',
      guests: 50,
      budget: 100000,
      couplePhotoUrl: 'http://localhost:3001/api/uploads/files/acctdel-photo.jpg',
      dayPlan: [{ time: '12:00', title: 'Церемонія' }],
      seatingPlan: { tables: [] },
      members: { create: { userId: ownerId, role: 'OWNER' } },
      tasks: { create: [{ title: 'Задача' }] },
      guestList: { create: [{ name: 'Гість' }] },
      website: { create: { slug: `${TAG}-site-${ownerId}`, published: true, content: { hero: 'x' } } },
      invitation: { create: {} },
      dayPlanShare: { create: { grants: { create: { email: 'helper@test.local', name: 'Helper' } } } },
      invites: { create: { expiresAt: new Date(Date.now() + 86400000) } },
    },
  });
  const vendor = await prisma.externalVendor.create({
    data: { userId: ownerId, name: 'Фотограф', category: 'photo', city: 'Київ' },
  });
  await prisma.budgetItem.create({
    data: { weddingId: wedding.id, category: 'photo', title: 'Фото', externalVendorId: vendor.id },
  });
  await prisma.notification.create({
    data: { id: `${TAG}-n-${ownerId}`, weddingId: wedding.id, recipientId: ownerId, type: 't', dedupKey: 'k' },
  });
  await prisma.pushDevice.create({ data: { userId: ownerId, token: `${TAG}-push-${ownerId}` } });
  await prisma.userActivityDay.create({ data: { userId: ownerId, day: new Date('2026-12-01') } });
  await prisma.adminUserNote.create({ data: { userId: ownerId, body: 'note' } });
  const owner = await prisma.user.findUniqueOrThrow({ where: { id: ownerId } });
  await prisma.contactMessage.create({ data: { name: 'x', email: owner.email.toUpperCase(), message: 'hi' } });
  await prisma.user.update({ where: { id: ownerId }, data: { refreshTokenHash: 'hash' } });
  return wedding;
}

describe('deleteUserAccount (база)', async () => {
  const prisma = await connect();
  const skip = prisma ? false : 'немає локального Postgres (apps/api/.env)';
  const { deleteUserAccount } = await import('./account-deletion');

  before(async () => {
    if (prisma) await prisma.user.deleteMany({ where: { email: { startsWith: 'acctdel-' } } });
  });
  after(async () => {
    if (!prisma) return;
    await prisma.user.deleteMany({ where: { email: { startsWith: TAG } } });
    await prisma.contactMessage.deleteMany({ where: { email: { startsWith: TAG, mode: 'insensitive' } } });
    await prisma.$disconnect();
  });

  it('власник без партнера: весілля і всі дані зникають, сайт недоступний', { skip }, async () => {
    const db = prisma!;
    const owner = await makeUser(db, 'solo');
    const wedding = await makeFullWedding(db, owner.id);

    const result = await deleteUserAccount(db, owner.id);

    assert.equal(result.weddingDeleted, true);
    assert.equal(result.transferredTo, null);
    assert.ok(result.uploadUrls.includes('http://localhost:3001/api/uploads/files/acctdel-photo.jpg'));

    const w = { weddingId: wedding.id };
    const left = {
      user: await db.user.count({ where: { id: owner.id } }),
      wedding: await db.wedding.count({ where: { id: wedding.id } }),
      members: await db.weddingMember.count({ where: w }),
      invites: await db.weddingInvite.count({ where: w }),
      tasks: await db.task.count({ where: w }),
      guests: await db.guest.count({ where: w }),
      budget: await db.budgetItem.count({ where: w }),
      vendors: await db.externalVendor.count({ where: { userId: owner.id } }),
      site: await db.weddingWebsite.count({ where: { slug: `${TAG}-site-${owner.id}` } }),
      invitation: await db.weddingInvitation.count({ where: w }),
      dayPlanShare: await db.dayPlanShare.count({ where: w }),
      grants: await db.dayPlanShareGrant.count({ where: { email: 'helper@test.local', share: { weddingId: wedding.id } } }),
      notifications: await db.notification.count({ where: w }),
      push: await db.pushDevice.count({ where: { userId: owner.id } }),
      activity: await db.userActivityDay.count({ where: { userId: owner.id } }),
      notes: await db.adminUserNote.count({ where: { userId: owner.id } }),
      contact: await db.contactMessage.count({ where: { email: { equals: owner.email, mode: 'insensitive' } } }),
    };
    for (const [key, count] of Object.entries(left)) assert.equal(count, 0, `лишилось: ${key}`);
  });

  it('власник з партнером: весілля переходить партнерові, особисте видаляється', { skip }, async () => {
    const db = prisma!;
    const owner = await makeUser(db, 'owner');
    const partner = await makeUser(db, 'partner');
    const wedding = await makeFullWedding(db, owner.id);
    await db.weddingMember.create({ data: { weddingId: wedding.id, userId: partner.id, role: 'PARTNER' } });

    const result = await deleteUserAccount(db, owner.id);

    assert.equal(result.transferredTo, partner.id);
    assert.equal(result.weddingDeleted, false);
    assert.deepEqual(result.uploadUrls, []);
    const kept = await db.wedding.findUniqueOrThrow({ where: { id: wedding.id }, include: { website: true } });
    assert.equal(kept.userId, partner.id);
    assert.equal(kept.website?.slug, `${TAG}-site-${owner.id}`);
    assert.equal((await db.weddingMember.findUniqueOrThrow({ where: { userId: partner.id } })).role, 'OWNER');
    assert.equal(await db.guest.count({ where: { weddingId: wedding.id } }), 1);
    // Підрядник з бюджету переїхав до партнера разом із рядком бюджету.
    assert.equal(await db.externalVendor.count({ where: { userId: partner.id } }), 1);
    assert.equal(await db.budgetItem.count({ where: { weddingId: wedding.id } }), 1);
    assert.equal(await db.weddingInvite.count({ where: { weddingId: wedding.id, acceptedAt: null } }), 0);
    assert.equal(await db.user.count({ where: { id: owner.id } }), 0);
    assert.equal(await db.notification.count({ where: { recipientId: owner.id } }), 0);
    assert.equal(await db.pushDevice.count({ where: { userId: owner.id } }), 0);
  });

  it('партнер: прибирається лише його доступ, весілля лишається власникові', { skip }, async () => {
    const db = prisma!;
    const owner = await makeUser(db, 'owner2');
    const partner = await makeUser(db, 'partner2');
    const wedding = await makeFullWedding(db, owner.id);
    await db.weddingMember.create({ data: { weddingId: wedding.id, userId: partner.id, role: 'PARTNER' } });
    await db.weddingInvite.create({
      data: { weddingId: wedding.id, expiresAt: new Date(), acceptedAt: new Date(), acceptedBy: partner.id },
    });

    const result = await deleteUserAccount(db, partner.id);

    assert.equal(result.transferredTo, null);
    assert.equal(result.weddingDeleted, false);
    assert.equal((await db.wedding.findUniqueOrThrow({ where: { id: wedding.id } })).userId, owner.id);
    assert.equal(await db.weddingMember.count({ where: { userId: partner.id } }), 0);
    assert.equal(await db.weddingInvite.count({ where: { acceptedBy: partner.id } }), 0);
    assert.equal(await db.user.count({ where: { id: partner.id } }), 0);
  });
});
