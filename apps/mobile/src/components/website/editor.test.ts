import {
  dateLabelToIso,
  isEmptyEvent,
  isoToDateLabel,
  joinNames,
  pickDetails,
  setGalleryImage,
  slugDraft,
  slugFromAddress,
  splitHeadline,
  toggleDetails,
} from "./editor";
import type { WebsiteSections } from "@/lib/website-api";

test("headline and names", () => {
  expect(splitHeadline("Олена та Тарас")).toEqual(["Олена", "Тарас"]);
  expect(joinNames("Олена", "")).toBe("Олена");
});

test("slug keeps a trailing dash while typing", () => {
  expect(slugDraft("Olena_")).toBe("olena-");
});

test("slug from the full address", () => {
  expect(slugFromAddress("olena-taras.fata.studio")).toBe("olena-taras");
  expect(slugFromAddress("olena-tara.fata.studio")).toBe("olena-tara");
  expect(slugFromAddress("olena-taras-.fata.studio")).toBe("olena-taras-");
  expect(slugFromAddress("o.fata.studiol")).toBe("ol");
  expect(slugFromAddress("https://Olena.fata.studi")).toBe("olena");
  expect(slugFromAddress("")).toBe("");
});

test("date label both ways", () => {
  expect(dateLabelToIso("2.05.27")).toBe("2027-05-02");
  expect(isoToDateLabel("2027-05-02")).toBe("02.05.2027");
});

test("gallery keeps positions and trims the tail", () => {
  expect(setGalleryImage([], 2, "a")).toEqual(["", "", "a"]);
  expect(setGalleryImage(["", "", "a"], 2, "")).toEqual([]);
});

test("details block remembers which items were on", () => {
  const sections = { dressCode: false, registry: true, travel: true, gallery: false, rsvp: true, qa: false } as WebsiteSections;
  const remembered = pickDetails(sections);
  const off = toggleDetails(sections, false);
  expect(pickDetails(off)).toBeNull();
  expect({ ...off, ...remembered }).toEqual(sections);
});

test("empty event is deleted without asking", () => {
  expect(isEmptyEvent({ time: "", title: " ", detail: "" })).toBe(true);
  expect(isEmptyEvent({ time: "15:00", title: "", detail: "" })).toBe(false);
});
