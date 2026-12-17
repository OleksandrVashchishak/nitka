import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  accessTime,
  busiestIp,
  fail2banTime,
  isBanLine,
  parseAccessLine,
  summarize,
  tailRotated,
  tailSince,
} from './logs';

const L = (ip: string, t: string, req: string, status: number) =>
  `${ip} - - [${t} +0200] "${req}" ${status} 188 "-" "curl/8.18.0"`;

test('parseAccessLine: звичайний рядок', () => {
  const e = parseAccessLine(L('3.41.210.133', '17/Dec/2026:17:24:37', 'GET /api/health?x=1 HTTP/2.0', 200));
  assert.ok(e);
  assert.equal(e.ip, '3.41.210.133');
  assert.equal(e.method, 'GET');
  assert.equal(e.path, '/api/health');
  assert.equal(e.status, 200);
  assert.equal(new Date(e.time).toISOString(), '2026-12-17T15:24:37.000Z');
});

test('parseAccessLine: сміттєвий запит сканера і IPv6', () => {
  const e = parseAccessLine('2a01:4f8::1 - - [01/Jan/2027:00:00:01 +0200] "\\x16\\x03\\x01" 400 157 "-" "-"');
  assert.ok(e);
  assert.equal(e.ip, '2a01:4f8::1');
  assert.equal(e.status, 400);
  assert.equal(parseAccessLine('not a log line'), null);
  assert.ok(Number.isNaN(accessTime('garbage')));
});

test('summarize: 4xx/5xx/429, топ IP і 404', () => {
  const lines = [
    L('1.1.1.1', '17/Dec/2026:10:00:00', 'GET /.env HTTP/1.1', 404),
    L('1.1.1.1', '17/Dec/2026:10:00:01', 'GET /wp-admin/ HTTP/1.1', 404),
    L('1.1.1.1', '17/Dec/2026:10:00:02', 'GET /.env?a HTTP/1.1', 404),
    L('2.2.2.2', '17/Dec/2026:10:00:03', 'POST /api/auth/login HTTP/2.0', 429),
    L('3.3.3.3', '17/Dec/2026:10:00:04', 'GET / HTTP/2.0', 502),
    L('3.3.3.3', '17/Dec/2026:10:00:05', 'GET / HTTP/2.0', 200),
  ];
  const s = summarize(lines.map((l) => parseAccessLine(l)!));
  assert.equal(s.total, 6);
  assert.equal(s.uniqueIps, 3);
  assert.equal(s.s4xx, 4);
  assert.equal(s.s5xx, 1);
  assert.equal(s.s429, 1);
  assert.deepEqual(s.topIps[0], ['1.1.1.1', 3]);
  assert.deepEqual(s.top404[0], ['/.env', 2]);
  assert.deepEqual(busiestIp(lines.map((l) => parseAccessLine(l)!)), ['1.1.1.1', 3]);
});

test('fail2ban: час і рядок бану', () => {
  const ban = '2026-12-17 16:01:02,123 fail2ban.actions        [812]: NOTICE  [sshd] Ban 1.2.3.4';
  const unban = '2026-12-17 16:11:02,123 fail2ban.actions        [812]: NOTICE  [sshd] Unban 1.2.3.4';
  assert.ok(isBanLine(ban));
  assert.ok(!isBanLine(unban));
  assert.equal(new Date(fail2banTime(ban)).toISOString(), '2026-12-17T14:01:02.000Z');
  // Літній час (+03:00)
  assert.equal(new Date(fail2banTime('2026-07-01 12:00:00,000 x')).toISOString(), '2026-07-01T09:00:00.000Z');
});

test('tailSince читає з кінця лише вікно, tailRotated дочитує .1', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'fata-bot-'));
  const file = path.join(dir, 'access.log');
  const old: string[] = [];
  // Багато старих рядків, щоб перевірити читання шматками
  for (let i = 0; i < 5000; i++) old.push(L('9.9.9.9', '16/Dec/2026:10:00:00', `GET /old/${i} HTTP/1.1`, 200));
  const fresh = [
    L('1.1.1.1', '17/Dec/2026:10:00:00', 'GET /a HTTP/1.1', 200),
    L('1.1.1.1', '17/Dec/2026:10:00:30', 'GET /b HTTP/1.1', 200),
  ];
  await fs.writeFile(file, [...old, ...fresh].join('\n') + '\n');
  const since = Date.parse('2026-12-17T07:59:00Z');
  const r = await tailSince(file, since, accessTime);
  assert.equal(r.lines.length, 2);
  assert.equal(r.reachedStart, false);
  assert.match(r.lines[0], /GET \/a/);

  // Ротація: поточний файл починається пізніше вікна → беремо й .1
  await fs.writeFile(`${file}.1`, [...old, fresh[0]].join('\n') + '\n');
  await fs.writeFile(file, fresh[1] + '\n');
  const rr = await tailRotated(file, since, accessTime);
  assert.equal(rr.lines.length, 2);
  assert.match(rr.lines[0], /GET \/a/);
  assert.match(rr.lines[1], /GET \/b/);

  // Немає файлу — порожньо, без помилки
  const none = await tailRotated(path.join(dir, 'nope.log'), since, accessTime);
  assert.equal(none.lines.length, 0);
  await fs.rm(dir, { recursive: true, force: true });
});
