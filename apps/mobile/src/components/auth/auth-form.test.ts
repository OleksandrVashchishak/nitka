import { basicsErrors, detailsErrors, emailError, hasErrors, loginErrors, passwordError, withoutError } from "./auth-form";

describe("auth form errors", () => {
  it("checks email and password", () => {
    expect(emailError("")).toBe("Вкажіть електронну пошту");
    expect(emailError("anna@")).toBe("Перевірте адресу пошти");
    expect(emailError(" anna@example.com ")).toBeNull();
    expect(passwordError("", 8)).toBe("Вкажіть пароль");
    expect(passwordError("1234567", 8)).toBe("Щонайменше 8 символів");
    expect(passwordError("12345678", 8)).toBeNull();
  });

  it("collects only failing fields", () => {
    expect(loginErrors({ email: "anna@example.com", password: "secret1" }, 6)).toEqual({});
    expect(loginErrors({ email: "", password: "1" }, 6)).toEqual({
      email: "Вкажіть електронну пошту",
      password: "Щонайменше 6 символів",
    });
    expect(hasErrors({})).toBe(false);
  });

  it("validates onboarding steps per field", () => {
    expect(basicsErrors({ firstName: " ", partnerFirstName: "Андрій", date: "", dateUndecided: false })).toEqual({
      firstName: "Вкажіть ваше імʼя",
      date: "Оберіть дату або позначте «Ми ще вирішуємо»",
    });
    expect(basicsErrors({ firstName: "Марія", partnerFirstName: "Андрій", date: "", dateUndecided: true })).toEqual({});
    expect(detailsErrors({ city: "", cityUndecided: false, guestBand: "" })).toEqual({
      city: "Вкажіть місто або оберіть «Ще не знаємо»",
      guests: "Оберіть орієнтовну кількість гостей",
    });
    expect(detailsErrors({ city: "", cityUndecided: true, guestBand: "50-100" })).toEqual({});
  });

  it("clears one field", () => {
    const errors = { email: "a", password: "b" };
    expect(withoutError(errors, "email")).toEqual({ password: "b" });
    expect(withoutError(errors, "city")).toBe(errors);
  });
});
