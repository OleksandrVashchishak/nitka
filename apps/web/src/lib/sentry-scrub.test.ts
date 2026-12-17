import { describe, expect, it } from "vitest";
import { scrubSentryEvent, scrubUrl } from "./sentry-scrub";

describe("scrubUrl", () => {
  it("ховає токени запрошень і скидання пароля", () => {
    expect(scrubUrl("https://fatastudio.com/partner-invite/abc123?x=1")).toBe(
      "https://fatastudio.com/partner-invite/:id?x=1",
    );
    expect(scrubUrl("/day-plan/shared/tok-9/view")).toBe("/day-plan/shared/:id/view");
    expect(scrubUrl("/reset-password?token=secret&a=1")).toBe("/reset-password?token=:redacted&a=1");
  });

  it("не чіпає звичайні адреси", () => {
    expect(scrubUrl("https://fatastudio.com/guests")).toBe("https://fatastudio.com/guests");
    expect(scrubUrl("/w/anna-i-taras")).toBe("/w/anna-i-taras");
  });
});

describe("scrubSentryEvent", () => {
  it("прибирає cookie, авторизацію й токени з URL", () => {
    const event = scrubSentryEvent({
      request: {
        url: "https://fatastudio.com/partner-invite/abc",
        query_string: "token=1",
        cookies: { a: "b" },
        headers: { authorization: "Bearer x", "user-agent": "ua" },
      },
      breadcrumbs: [{ data: { url: "/day-plan/invite/zzz" } }],
    });
    expect(event.request?.url).toBe("https://fatastudio.com/partner-invite/:id");
    expect(event.request?.query_string).toBeUndefined();
    expect(event.request?.cookies).toBeUndefined();
    expect(event.request?.headers).toEqual({ "user-agent": "ua" });
    expect(event.breadcrumbs?.[0].data?.url).toBe("/day-plan/invite/:id");
  });
});
