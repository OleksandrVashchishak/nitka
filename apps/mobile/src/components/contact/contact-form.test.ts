import {
  contactDefaults,
  EMPTY_ANSWERS,
  feedbackMessage,
  sendErrorText,
  toggleRating,
} from "./contact-form";

describe("contact-form", () => {
  it("prefills the name from the wedding, then from the account", () => {
    const user = { name: " Оля ", email: " olya@test.local " };
    expect(contactDefaults({ partnerOneName: " Марія " }, user)).toEqual({ name: "Марія", email: "olya@test.local" });
    expect(contactDefaults({ partnerOneName: "  " }, user)).toEqual({ name: "Оля", email: "olya@test.local" });
    expect(contactDefaults(null, null)).toEqual({ name: "", email: "" });
  });

  it("unsets the rating on a second tap", () => {
    expect(toggleRating(null, 7)).toBe(7);
    expect(toggleRating(7, 7)).toBeNull();
    expect(toggleRating(7, 3)).toBe(3);
  });

  it("needs a rating or at least one answer", () => {
    expect(feedbackMessage(null, EMPTY_ANSWERS)).toBeNull();
    expect(feedbackMessage(null, { ...EMPTY_ANSWERS, liked: "   " })).toBeNull();
  });

  it("builds the message like the web: title, rating, filled answers only", () => {
    expect(feedbackMessage(9, { ...EMPTY_ANSWERS, improve: " Темна тема ", extra: "Дякую" })).toBe(
      [
        "Відгук і пропозиції",
        "Оцінка продукту: 9/10",
        "Що можна було б покращити?\nТемна тема",
        "Маєте що додати?\nДякую",
      ].join("\n\n"),
    );
    expect(feedbackMessage(null, { ...EMPTY_ANSWERS, disliked: "Нічого" })).toBe(
      "Відгук і пропозиції\n\nЩо вам не подобається?\nНічого",
    );
  });

  it("shows the server text or a fallback", () => {
    expect(sendErrorText(new Error("email must be an email"))).toBe("email must be an email");
    expect(sendErrorText("oops")).toBe("Не вдалося надіслати");
  });
});
