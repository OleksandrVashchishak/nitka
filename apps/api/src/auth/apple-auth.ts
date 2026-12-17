// Sign in with Apple: перевірка identity token з апки (iOS) і робота з REST API Apple
// (обмін authorization code на refresh token, відкликання при видаленні акаунта).
// Налаштування — docs/deploy/APPLE-AUTH.md. Змінні:
//   APPLE_CLIENT_IDS   — bundle id апки (кілька — через кому), aud токена;
//   APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY — ключ .p8 «Sign in with Apple»
//                        (без них вхід працює, але токен при видаленні не відкликається).
import { createPublicKey, type JsonWebKey } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';

export const APPLE_ISSUER = 'https://appleid.apple.com';
const KEYS_URL = 'https://appleid.apple.com/auth/keys';
const TOKEN_URL = 'https://appleid.apple.com/auth/token';
const REVOKE_URL = 'https://appleid.apple.com/auth/revoke';
const KEYS_TTL_MS = 60 * 60 * 1000;
/** Apple дозволяє до 6 місяців; секрет короткоживучий, генеруємо на кожен запит. */
const CLIENT_SECRET_TTL_S = 5 * 60;

export type AppleJwk = JsonWebKey & { kid: string; alg?: string };
export type AppleKeysFetcher = () => Promise<AppleJwk[]>;

export type AppleProfile = {
  sub: string;
  /** null — Apple не передав пошту (буває при повторних входах). */
  email: string | null;
  isPrivateEmail: boolean;
};

export function appleClientIds() {
  return (process.env.APPLE_CLIENT_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

let cachedKeys: { at: number; keys: AppleJwk[] } | null = null;

export const fetchAppleKeys: AppleKeysFetcher = async () => {
  if (cachedKeys && Date.now() - cachedKeys.at < KEYS_TTL_MS) return cachedKeys.keys;
  const res = await fetch(KEYS_URL);
  if (!res.ok) throw new Error(`Apple keys: HTTP ${res.status}`);
  const body = (await res.json()) as { keys?: AppleJwk[] };
  const keys = body.keys ?? [];
  cachedKeys = { at: Date.now(), keys };
  return keys;
};

/** `email_verified` / `is_private_email` Apple шле то рядком "true", то boolean. */
function claimTrue(value: unknown) {
  return value === true || value === 'true';
}

/**
 * Перевіряє підпис (ключі Apple), iss, aud (bundle id) і строк дії identity token.
 * Кидає Error, якщо токен недійсний.
 */
export async function verifyAppleIdentityToken(
  jwt: JwtService,
  identityToken: string,
  audiences: string[],
  getKeys: AppleKeysFetcher = fetchAppleKeys,
): Promise<AppleProfile> {
  const decoded = jwt.decode(identityToken, { complete: true }) as {
    header?: { kid?: string; alg?: string };
  } | null;
  if (!audiences.length) throw new Error('Apple token: no audiences');
  const kid = decoded?.header?.kid;
  if (!kid) throw new Error('Apple token: no kid');

  let jwk = (await getKeys()).find((key) => key.kid === kid);
  if (!jwk && getKeys === fetchAppleKeys) {
    // Apple міг змінити ключі — один раз перечитуємо без кешу.
    cachedKeys = null;
    jwk = (await getKeys()).find((key) => key.kid === kid);
  }
  if (!jwk) throw new Error('Apple token: unknown kid');

  const publicKey = createPublicKey({ key: jwk, format: 'jwk' })
    .export({ type: 'spki', format: 'pem' })
    .toString();
  const payload = await jwt.verifyAsync<Record<string, unknown>>(identityToken, {
    publicKey,
    algorithms: ['RS256'],
    issuer: APPLE_ISSUER,
    audience: audiences as [string, ...string[]],
  });

  const sub = typeof payload.sub === 'string' ? payload.sub : '';
  if (!sub) throw new Error('Apple token: no sub');
  const rawEmail = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  // Непідтверджену пошту не використовуємо для привʼязки до наявного акаунта.
  const email = rawEmail && claimTrue(payload.email_verified ?? true) ? rawEmail : null;
  return { sub, email, isPrivateEmail: claimTrue(payload.is_private_email) };
}

type AppleKeyConfig = { teamId: string; keyId: string; privateKey: string };

/** Ключ .p8 з env (переноси рядків можна писати як \n). null — не налаштовано. */
export function appleKeyConfig(): AppleKeyConfig | null {
  const teamId = process.env.APPLE_TEAM_ID?.trim();
  const keyId = process.env.APPLE_KEY_ID?.trim();
  const privateKey = process.env.APPLE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim();
  if (!teamId || !keyId || !privateKey) return null;
  return { teamId, keyId, privateKey };
}

/** client_secret для REST API Apple: JWT ES256, kid = Key ID, iss = Team ID, sub = client_id. */
export function appleClientSecret(jwt: JwtService, config: AppleKeyConfig, clientId: string) {
  return jwt.sign(
    { iss: config.teamId, aud: APPLE_ISSUER, sub: clientId },
    {
      privateKey: config.privateKey,
      algorithm: 'ES256',
      keyid: config.keyId,
      expiresIn: CLIENT_SECRET_TTL_S,
    },
  );
}

/** Обмін authorization code (з апки, діє 5 хв) на refresh token — для відкликання потім. */
export async function exchangeAppleCode(
  jwt: JwtService,
  config: AppleKeyConfig,
  clientId: string,
  code: string,
): Promise<string | null> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: appleClientSecret(jwt, config, clientId),
      code,
      grant_type: 'authorization_code',
    }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { refresh_token?: string };
  return body.refresh_token ?? null;
}

/** Відкликає доступ апки до Apple ID користувача (вимога Apple при видаленні акаунта). */
export async function revokeAppleToken(
  jwt: JwtService,
  config: AppleKeyConfig,
  clientId: string,
  refreshToken: string,
): Promise<boolean> {
  const res = await fetch(REVOKE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: appleClientSecret(jwt, config, clientId),
      token: refreshToken,
      token_type_hint: 'refresh_token',
    }),
  });
  return res.ok;
}
