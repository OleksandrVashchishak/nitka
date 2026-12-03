import { dateLabelToIso, isoToDateLabel, joinNames, setGalleryImage, slugDraft, splitHeadline } from "./editor";

test("headline and names", () => {
  expect(splitHeadline("Олена та Тарас")).toEqual(["Олена", "Тарас"]);
  expect(joinNames("Олена", "")).toBe("Олена");
});

test("slug keeps a trailing dash while typing", () => {
  expect(slugDraft("Olena_")).toBe("olena-");
});

test("date label both ways", () => {
  expect(dateLabelToIso("2.05.27")).toBe("2027-05-02");
  expect(isoToDateLabel("2027-05-02")).toBe("02.05.2027");
});

test("gallery keeps positions and trims the tail", () => {
  expect(setGalleryImage([], 2, "a")).toEqual(["", "", "a"]);
  expect(setGalleryImage(["", "", "a"], 2, "")).toEqual([]);
});
