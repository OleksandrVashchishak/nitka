import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatFunnel, formatPeriod, formatSources, pct, pctChange, truncate, type PeriodCounts } from './stats';

const zero: PeriodCounts = { users: 0, usersGoogle: 0, weddings: 0, guests: 0, sitesPublished: 0, active: 0, contacts: 0 };

test('pctChange', () => {
  assert.equal(pctChange(0, 0), '—');
  assert.equal(pctChange(5, 0), '▲ нове');
  assert.equal(pctChange(15, 10), '▲ 50%');
  assert.equal(pctChange(5, 10), '▼ 50%');
  assert.equal(pctChange(10, 10), '= 0%');
});

test('pct', () => {
  assert.equal(pct(1, 0), '—');
  assert.equal(pct(1, 3), '33%');
});

test('formatPeriod: без порівняння й з порівнянням', () => {
  const today = formatPeriod('📊 Сьогодні', { ...zero, users: 2, usersGoogle: 1 });
  assert.match(today, /Нові юзери: <b>2<\/b> \(Google: 1\)/);
  assert.doesNotMatch(today, /▲|▼/);

  const week = formatPeriod(
    'Тиждень',
    { ...zero, users: 4, guests: 10 },
    { ...zero, users: 2, guests: 20 },
    { users: 50, weddings: 40, guests: 900, sitesPublished: 3, contacts: 7 },
  );
  assert.match(week, /Нові юзери: <b>4<\/b> \(Google: 0\)  <i>▲ 100%<\/i>  · всього 50/);
  assert.match(week, /Додано гостей: <b>10<\/b>  <i>▼ 50%<\/i>  · всього 900/);
  assert.match(week, /Активні юзери: <b>0<\/b>  <i>—<\/i>$/m);
});

test('formatPeriod екранує заголовок', () => {
  assert.match(formatPeriod('<x>', zero), /&lt;x&gt;/);
});

test('formatFunnel', () => {
  const t = formatFunnel({ registered: 10, verified: 8, withWedding: 7, withGuest: 5, withSite: 2, published: 1 });
  assert.match(t, /1\. Зареєструвались: <b>10<\/b>\n/);
  assert.match(t, /Підтвердили email: <b>8<\/b>  \(80%\)/);
  assert.match(t, /Опублікували сайт: <b>1<\/b>  \(10%\)/);
  assert.match(formatFunnel({ registered: 0, verified: 0, withWedding: 0, withGuest: 0, withSite: 0, published: 0 }), /Поки ніхто/);
});

test('formatSources', () => {
  assert.match(formatSources([]), /Даних поки немає/);
  const t = formatSources([
    { source: 'Instagram', count: 3 },
    { source: '<b>', count: 1 },
  ]);
  assert.match(t, /1\. Instagram — <b>3<\/b> \(75%\)/);
  assert.match(t, /2\. &lt;b&gt; — <b>1<\/b> \(25%\)/);
  assert.match(t, /Усього відповідей: 4/);
});

test('truncate', () => {
  assert.equal(truncate('  a\n\nb  ', 10), 'a b');
  assert.equal(truncate('abcdef', 4), 'abc…');
});
