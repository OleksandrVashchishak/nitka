/**
 * Sign in with Apple: перевірка identity token (власна пара ключів замість ключів Apple)
 * і client_secret для REST API. Без мережі. Запуск: `npm test` в apps/api.
 */
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { describe, it } from 'node:test';
import { JwtService } from '@nestjs/jwt';
import {
  APPLE_ISSUER,
  appleClientSecret,
  verifyAppleIdentityToken,
  type AppleJwk,
} from './apple-auth';

const BUNDLE_ID = 'com.fatastudio.app';
const jwt = new JwtService({});
const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...rsa.publicKey.export({ format: 'jwk' }), kid: 'test-kid', alg: 'RS256' } as AppleJwk;
const keys = async () => [jwk];

function token(claims: Record<string, unknown>, options: { kid?: string; expiresIn?: number } = {}) {
  return jwt.sign(
    { iss: APPLE_ISSUER, aud: BUNDLE_ID, sub: '001234.abc', ...claims },
    {
      privateKey: rsa.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
      algorithm: 'RS256',
      keyid: options.kid ?? 'test-kid',
      expiresIn: options.expiresIn ?? 600,
    },
  );
}

describe('verifyAppleIdentityToken', () => {
  it('приймає чинний токен і нормалізує пошту', async () => {
    const profile = await verifyAppleIdentityToken(
      jwt,
      token({ email: 'Olena@Example.com', email_verified: 'true', is_private_email: 'false' }),
      [BUNDLE_ID],
      keys,
    );
    assert.deepEqual(profile, { sub: '001234.abc', email: 'olena@example.com', isPrivateEmail: false });
  });

  it('прихована пошта Apple (boolean-клейми)', async () => {
    const profile = await verifyAppleIdentityToken(
      jwt,
      token({ email: 'x1@privaterelay.appleid.com', email_verified: true, is_private_email: true }),
      [BUNDLE_ID],
      keys,
    );
    assert.equal(profile.email, 'x1@privaterelay.appleid.com');
    assert.equal(profile.isPrivateEmail, true);
  });

  it('без пошти або з непідтвердженою — email null', async () => {
    const noEmail = await verifyAppleIdentityToken(jwt, token({}), [BUNDLE_ID], keys);
    assert.equal(noEmail.email, null);
    const unverified = await verifyAppleIdentityToken(
      jwt,
      token({ email: 'a@b.c', email_verified: 'false' }),
      [BUNDLE_ID],
      keys,
    );
    assert.equal(unverified.email, null);
  });

  it('відхиляє чужий bundle id, чужий iss, прострочений токен і невідомий ключ', async () => {
    await assert.rejects(verifyAppleIdentityToken(jwt, token({ aud: 'com.other' }), [BUNDLE_ID], keys));
    await assert.rejects(verifyAppleIdentityToken(jwt, token({ iss: 'https://evil.example' }), [BUNDLE_ID], keys));
    await assert.rejects(verifyAppleIdentityToken(jwt, token({}, { expiresIn: -10 }), [BUNDLE_ID], keys));
    await assert.rejects(verifyAppleIdentityToken(jwt, token({}, { kid: 'other' }), [BUNDLE_ID], keys));
  });

  it('відхиляє токен, підписаний іншим ключем', async () => {
    const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const forged = jwt.sign(
      { iss: APPLE_ISSUER, aud: BUNDLE_ID, sub: 'x' },
      {
        privateKey: other.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
        algorithm: 'RS256',
        keyid: 'test-kid',
        expiresIn: 600,
      },
    );
    await assert.rejects(verifyAppleIdentityToken(jwt, forged, [BUNDLE_ID], keys));
  });
});

describe('appleClientSecret', () => {
  it('ES256 з kid, iss = Team ID, sub = client_id, aud = Apple', () => {
    const ec = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const secret = appleClientSecret(
      jwt,
      {
        teamId: 'TEAM123456',
        keyId: 'KEY1234567',
        privateKey: ec.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
      },
      BUNDLE_ID,
    );
    const decoded = jwt.decode(secret, { complete: true }) as {
      header: { alg: string; kid: string };
      payload: { iss: string; sub: string; aud: string; exp: number; iat: number };
    };
    assert.equal(decoded.header.alg, 'ES256');
    assert.equal(decoded.header.kid, 'KEY1234567');
    assert.equal(decoded.payload.iss, 'TEAM123456');
    assert.equal(decoded.payload.sub, BUNDLE_ID);
    assert.equal(decoded.payload.aud, APPLE_ISSUER);
    assert.ok(decoded.payload.exp - decoded.payload.iat <= 15777000);
    // Підпис справжній — перевіряється публічним ключем.
    jwt.verify(secret, {
      publicKey: ec.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
      algorithms: ['ES256'],
    });
  });
});
