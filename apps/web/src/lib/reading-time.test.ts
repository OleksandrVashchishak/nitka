import { describe, expect, it } from "vitest";
import { countWords, readingMinutes, readingTimeLabel } from "./reading-time";

describe("reading-time", () => {
  it("рахує слова без HTML-тегів і сутностей", () => {
    expect(countWords("<p>Один <b>два</b>&nbsp;три — чотири</p>", "п’ять")).toBe(5);
  });

  it("не менше хвилини", () => {
    expect(readingMinutes(10)).toBe(1);
    expect(readingMinutes(1260)).toBe(7);
  });

  it("узгоджує слово «хвилина»", () => {
    expect(readingTimeLabel(1)).toBe("1 хвилина читання");
    expect(readingTimeLabel(3)).toBe("3 хвилини читання");
    expect(readingTimeLabel(7)).toBe("7 хвилин читання");
    expect(readingTimeLabel(12)).toBe("12 хвилин читання");
    expect(readingTimeLabel(21)).toBe("21 хвилина читання");
    expect(readingTimeLabel(22)).toBe("22 хвилини читання");
  });
});
