export type Role = "COUPLE" | "GUEST";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  /** Лише з /auth/me: false — акаунт з Google без пароля. */
  hasPassword?: boolean;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
  /** Тільки після реєстрації: на пошту надіслано лист для підтвердження. */
  verificationRequired?: boolean;
};

export class EmailNotVerifiedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailNotVerifiedError";
  }
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type AuthErrorBody = {
  message?: string | string[];
  statusCode?: number;
};

async function parseError(res: Response) {
  try {
    const body = (await res.json()) as AuthErrorBody;
    if (Array.isArray(body.message)) return body.message.join(", ");
    if (typeof body.message === "string") return body.message;
  } catch {
    /* ignore */
  }
  return "Щось пішло не так";
}

export async function checkEmailAvailable(
  email: string,
): Promise<{ available: boolean; email: string }> {
  const params = new URLSearchParams({ email: email.trim() });
  const res = await fetch(`${API_URL}/api/auth/check-email?${params}`, {
    method: "GET",
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function registerRequest(input: {
  email: string;
  password: string;
  name: string;
  role: "COUPLE";
}): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function loginRequest(input: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (res.status === 403) {
    const body = (await res
      .clone()
      .json()
      .catch(() => null)) as { code?: string; message?: string } | null;
    if (body?.code === "EMAIL_NOT_VERIFIED") {
      throw new EmailNotVerifiedError(body.message ?? "Підтвердь email");
    }
  }
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

/** Вхід через Google: `code` з popup вебу або `idToken` з нативного входу (апка). */
export async function googleAuthRequest(input: {
  code?: string;
  idToken?: string;
  name?: string;
}): Promise<AuthResponse & { created: boolean }> {
  const res = await fetch(`${API_URL}/api/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

/** Sign in with Apple (лише апка, iOS): identity token і authorization code з Apple. */
export async function appleAuthRequest(input: {
  identityToken: string;
  authorizationCode?: string;
  name?: string;
}): Promise<AuthResponse & { created: boolean }> {
  const res = await fetch(`${API_URL}/api/auth/apple`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function verifyEmailRequest(
  token: string,
): Promise<{ ok: boolean }> {
  const res = await fetch(`${API_URL}/api/auth/verify-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function resendVerificationRequest(
  email: string,
): Promise<{ ok: boolean }> {
  const res = await fetch(`${API_URL}/api/auth/resend-verification`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim() }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function forgotPasswordRequest(
  email: string,
): Promise<{ ok: boolean }> {
  const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim() }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function resetPasswordRequest(input: {
  token: string;
  password: string;
}): Promise<{ ok: boolean }> {
  const res = await fetch(`${API_URL}/api/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function meRequest(accessToken: string): Promise<AuthUser> {
  const res = await fetch(`${API_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function logoutRequest(accessToken: string) {
  await fetch(`${API_URL}/api/auth/logout`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export async function changePasswordRequest(
  accessToken: string,
  input: { currentPassword?: string; newPassword: string },
): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/api/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function deleteAccountRequest(
  accessToken: string,
  input: { password?: string },
): Promise<{ ok: boolean }> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/auth/account`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error("Немає звʼязку з сервером. Перевірте інтернет і спробуйте ще раз");
  }
  if (res.status === 401) {
    throw new Error("Сесію завершено. Увійдіть знову, щоб видалити акаунт");
  }
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export async function refreshRequest(
  refreshToken: string,
): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}
