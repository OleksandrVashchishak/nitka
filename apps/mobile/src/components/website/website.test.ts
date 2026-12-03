import { formatEditDate, summaryTexts, summaryVariant } from "./website";

const wedding = {
  partnerOneName: "Олена",
  partnerTwoName: "Андрій",
  date: "2027-06-12T12:00:00.000Z",
  city: "Львів",
};

test("variant: draft, unpublished, published", () => {
  expect(summaryVariant({ published: false, publishedAt: null })).toBe("draft");
  expect(summaryVariant({ published: false, publishedAt: wedding.date })).toBe("unpublished");
  expect(summaryVariant({ published: true, publishedAt: wedding.date })).toBe("published");
});

test("texts with and without a known date", () => {
  expect(summaryTexts({ wedding }).description).toBe(
    "Запрошення на весілля Олені і Андрія 12 червня 2027 р.",
  );
  expect(summaryTexts({ wedding: { ...wedding, dateUndecided: true } }).description).toBe(
    "Запрошення на весілля Олені і Андрія",
  );
});

test("edit date", () => {
  expect(formatEditDate("2027-06-02T12:00:00.000Z")).toBe("02.06.2027");
});
