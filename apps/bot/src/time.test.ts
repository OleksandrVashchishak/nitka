import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alertAllowed, emptyState } from './state';
import { memUsedPct, parseBackupLog, parseDeployLine, parseMeminfo } from './system';
import { kyivDate, kyivMidnight, kyivParts } from './time';

test('kyivMidnight: зима (+2) і літо (+3)', () => {
  assert.equal(kyivMidnight(new Date('2026-12-17T21:30:00Z')).toISOString(), '2026-12-16T22:00:00.000Z'); // 23:30 за Києвом
  assert.equal(kyivMidnight(new Date('2026-12-17T22:30:00Z')).toISOString(), '2026-12-17T22:00:00.000Z'); // 00:30 наступного дня
  assert.equal(kyivMidnight(new Date('2026-12-17T10:00:00Z')).toISOString(), '2026-12-16T22:00:00.000Z');
  assert.equal(kyivMidnight(new Date('2026-07-10T10:00:00Z')).toISOString(), '2026-07-09T21:00:00.000Z');
  assert.equal(kyivMidnight(new Date('2026-12-17T10:00:00Z'), 6).toISOString(), '2026-12-10T22:00:00.000Z');
  // Через перехід на літній час (29.03.2026)
  assert.equal(kyivMidnight(new Date('2026-03-30T10:00:00Z'), 2).toISOString(), '2026-03-27T22:00:00.000Z');
});

test('kyivDate і день тижня', () => {
  assert.equal(kyivDate(new Date('2026-12-17T22:30:00Z')), '2026-12-18');
  assert.equal(kyivParts(new Date('2026-12-21T08:00:00Z')).weekday, 1); // понеділок
  assert.equal(kyivParts(new Date('2026-12-21T08:00:00Z')).h, 10);
});

test('alertAllowed: антиспам', () => {
  const s = emptyState();
  assert.ok(alertAllowed(s, 'disk', 1_000_000, 1000));
  assert.ok(!alertAllowed(s, 'disk', 1_000_500, 1000));
  assert.ok(alertAllowed(s, 'disk', 1_001_000, 1000));
  assert.ok(alertAllowed(s, 'memory', 1_000_500, 1000));
});

test('meminfo', () => {
  const m = parseMeminfo('MemTotal:  8000000 kB\nMemFree: 1 kB\nMemAvailable: 4096000 kB\nSwapTotal: 4096000 kB\nSwapFree: 4096000 kB\n');
  assert.equal(m.totalMb, 7813);
  assert.equal(m.availMb, 4000);
  assert.equal(memUsedPct(m), 32);
});

test('журнали деплоїв і бекапів', () => {
  const d = parseDeployLine('2026-12-17T17:24:38+02:00\t5102498\tok\tЛендинг:\tБуло/Стало');
  assert.ok(d);
  assert.equal(d.sha, '5102498');
  assert.equal(d.result, 'ok');
  assert.equal(d.message, 'Лендинг:\tБуло/Стало');
  assert.equal(parseDeployLine('garbage'), null);

  const b = parseBackupLog('2026-12-18T03:31:00+02:00\tok\t412\tdb 1.2M');
  assert.ok(b);
  assert.equal(b.ok, true);
  assert.equal(b.r2Mb, 412);
  const f = parseBackupLog('2026-12-18T03:31:00+02:00\tfail\t-\tr2 ліміт');
  assert.equal(f?.r2Mb, null);
  assert.equal(f?.ok, false);
});
