// Jest: нативного модуля Google Sign-In у тестах немає (src/lib/google-sign-in.ts).
export const statusCodes = Object.freeze({
  SIGN_IN_CANCELLED: "SIGN_IN_CANCELLED",
  IN_PROGRESS: "IN_PROGRESS",
  PLAY_SERVICES_NOT_AVAILABLE: "PLAY_SERVICES_NOT_AVAILABLE",
  SIGN_IN_REQUIRED: "SIGN_IN_REQUIRED",
  NULL_PRESENTER: "NULL_PRESENTER",
});

export const GoogleSignin = {
  configure: jest.fn(),
  hasPlayServices: jest.fn().mockResolvedValue(true),
  signIn: jest.fn().mockResolvedValue({ type: "cancelled", data: null }),
  signOut: jest.fn().mockResolvedValue(null),
};

export function isSuccessResponse(response: { type: string }) {
  return response.type === "success";
}

export function isErrorWithCode(error: unknown): error is { code: string } {
  return typeof error === "object" && error !== null && "code" in error;
}
