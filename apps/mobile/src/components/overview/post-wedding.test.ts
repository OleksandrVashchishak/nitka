import { guestsCaption, postWeddingMeta, vendorsCaption } from "./post-wedding";

describe("postWeddingMeta", () => {
  it("дата й місто", () => {
    expect(postWeddingMeta({ date: "2026-10-12", city: "Львів" })).toBe("12 жовтня 2026 · Львів");
  });
  it("ISO-дата з часом і без міста", () => {
    expect(postWeddingMeta({ date: "2026-01-03T00:00:00.000Z", city: "Київ", cityUndecided: true })).toBe(
      "3 січня 2026",
    );
  });
  it("порожньо, якщо дати немає", () => {
    expect(postWeddingMeta({ date: "", city: "" })).toBe("");
  });
});

describe("підписи цифр", () => {
  it("відмінює гостей і підрядників", () => {
    expect(guestsCaption(1)).toBe("гість");
    expect(guestsCaption(3)).toBe("гості");
    expect(guestsCaption(12)).toBe("гостей");
    expect(vendorsCaption(2)).toBe("підрядники");
    expect(vendorsCaption(21)).toBe("підрядник");
    expect(vendorsCaption(5)).toBe("підрядників");
  });
});
