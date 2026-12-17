import assert from 'node:assert/strict';
import { test } from 'node:test';
import { likePattern } from './db';
import { deployable, wasAttempted } from './deploycheck';
import { extractErrors, groupErrors } from './errors';
import { failedLogins, parseAccessLine } from './logs';
import { conversion, formatPeriod, formatProduct, formatReferrers, formatUserCard, type PeriodCounts } from './stats';

test('extractErrors: NestJS і Next.js, без шуму й рядків стека', () => {
  const api = extractErrors(
    [
      '[Nest] 812  - 12/17/2026, 7:48:00 PM   ERROR [ExceptionsHandler] Cannot read properties of undefined (reading \'id\')',
      'TypeError: Cannot read properties of undefined',
      '    at AuthService.login (/srv/fata/current/apps/api/dist/auth/auth.service.js:90:20)',
      '[Nest] 812  - 12/17/2026, 7:48:01 PM     LOG [RoutesResolver] AppController {/api}',
    ],
    'api',
  );
  assert.deepEqual(api, ["[ExceptionsHandler] Cannot read properties of undefined (reading 'id')"]);

  const web = extractErrors(
    [
      'Error: Failed to find Server Action "y". This request might be from an older or newer deployment.',
      'TypeError: fetch failed',
      '  [cause]: Error: connect ECONNREFUSED 127.0.0.1:3001',
      '      at <unknown> (Error: connect ECONNREFUSED 127.0.0.1:3001) {',
      ' ⨯ Error: boom',
      '  ▲ Next.js 15',
    ],
    'web',
  );
  assert.deepEqual(web, ['TypeError: fetch failed', 'Error: boom']);
});

test('groupErrors зліплює однакові з різними числами', () => {
  const g = groupErrors(['Timeout after 3001 ms', 'Timeout after 15 ms', 'Other', 'Timeout after 7 ms']);
  assert.equal(g.total, 4);
  assert.equal(g.top[0].count, 3);
  assert.equal(g.top[1].text, 'Other');
});

test('deployable: ті самі шляхи, що paths-ignore у воркфлоу', () => {
  assert.equal(deployable(['docs/deploy/X.md', 'README.md', 'apps/mobile/app.json', '.claude/rules/a.md']), false);
  assert.equal(deployable(['docs/a.md', 'apps/web/src/page.tsx']), true);
  assert.equal(deployable(['']), false);
  assert.equal(wasAttempted('aa7954d1234567890', ['c768f1f', 'aa7954d']), true);
  assert.equal(wasAttempted('bb7954d1234567890', ['aa7954d']), false);
});

test('failedLogins: лише POST /api/auth/login з 401/429', () => {
  const L = (req: string, st: number) =>
    parseAccessLine(`1.2.3.4 - - [17/Dec/2026:10:00:00 +0200] "${req}" ${st} 10 "-" "x"`)!;
  const res = failedLogins([
    L('POST /api/auth/login HTTP/2.0', 401),
    L('POST /api/auth/login HTTP/2.0', 429),
    L('POST /api/auth/login HTTP/2.0', 201),
    L('POST /api/auth/register HTTP/2.0', 401),
    L('GET /api/auth/login HTTP/2.0', 401),
  ]);
  assert.equal(res.length, 2);
});

test('likePattern екранує % і _', () => {
  assert.equal(likePattern('a_b%c'), '%a\\_b\\%c%');
});

const zero: PeriodCounts = { users: 0, usersGoogle: 0, weddings: 0, guests: 0, sitesPublished: 0, active: 0, contacts: 0 };

test('formatPeriod: апка, відвідувачі й конверсія', () => {
  const t = formatPeriod(
    'Тиждень',
    { ...zero, users: 3, appDevices: 2, appIos: 1, appAndroid: 1 },
    { ...zero, appDevices: 1 },
    undefined,
    { cur: { visitors: 400, pageviews: 1200 }, prev: { visitors: 200, pageviews: 500 } },
  );
  assert.match(t, /Нові пристрої в апці: <b>2<\/b> \(iOS 1 · Android 1\)  <i>▲ 100%<\/i>/);
  assert.match(t, /Відвідувачі сайту: <b>400<\/b> \(переглядів 1200\)  <i>▲ 100%<\/i>/);
  assert.match(t, /Конверсія відвідувач → реєстрація: <b>0\.8%<\/b>/);
  // Без Umami — без рядка про відвідувачів
  assert.doesNotMatch(formatPeriod('x', zero, undefined, undefined, { cur: null }), /Відвідувачі/);
  assert.equal(conversion(0, 0), '—');
  assert.equal(conversion(5, 20), '25%');
});

test('formatReferrers', () => {
  assert.equal(formatReferrers(null), '');
  assert.match(formatReferrers([{ source: 'instagram.com', visitors: 5 }]), /1\. instagram\.com — <b>5<\/b>/);
});

test('formatProduct', () => {
  const t = formatProduct({
    rsvp: { YES: 3, NO: 1 },
    sites: [{ slug: 'anna-i-petro', visitors: 12, views: 30 }],
    sleeping: { total: 11, list: [{ name: 'Оля', email: 'o@x.ua', lastDay: '2026-12-01' }] },
    app: { ios: 2, android: 3, other: 0, users: 4 },
    siteUrl: 'https://fatastudio.com',
    today: '2026-12-17',
  });
  assert.match(t, /Відповіли: <b>4<\/b> — так 3 · ні 1 · можливо 0/);
  assert.match(t, /https:\/\/fatastudio\.com\/w\/anna-i-petro — 12 відвідувачів, 30 переглядів/);
  assert.match(t, /Пристроїв: <b>5<\/b> \(iOS 2 · Android 3\), юзерів з апкою: 4/);
  assert.match(t, /Оля · <code>o@x\.ua<\/code> — 16 дн\. тому/);
  assert.match(t, /…і ще 10/);
  assert.match(formatProduct({ rsvp: {}, sites: null, sleeping: { total: 0, list: [] }, app: { ios: 0, android: 0, other: 0, users: 0 }, siteUrl: '', today: '2026-12-17' }), /Umami ще не підключено/);
});

test('formatUserCard', () => {
  const t = formatUserCard(
    {
      name: 'Оля <script>',
      email: 'o@x.ua',
      role: 'COUPLE',
      google: false,
      verified: false,
      blocked: false,
      createdAt: new Date('2026-12-01T10:00:00Z'),
      lastLoginAt: null,
      member: false,
      weddingDate: new Date('2027-06-20T00:00:00Z'),
      city: 'Львів',
      guests: 80,
      guestsYes: 12,
      slug: 'olia',
      published: true,
      lastDay: '2026-12-10',
      activeDays: 5,
      contacts: 1,
      devices: 2,
    },
    'https://fatastudio.com',
  );
  assert.match(t, /Оля &lt;script&gt;/);
  assert.match(t, /email \+ пароль · email не підтверджено ❌/);
  assert.match(t, /Реєстрація: 01\.12\.2026 · останній вхід: —/);
  assert.match(t, /Активних днів: 5 \(останній 10\.12\.2026\)/);
  assert.match(t, /Весілля: 20\.06\.2027, Львів · гостей 80 \(так: 12\)/);
  assert.match(t, /\/w\/olia \(опубліковано\)/);
});
