import { parseCustomDesign } from "./use-custom-design";

test("custom design state survives storage and ignores junk", () => {
  expect(parseCustomDesign(JSON.stringify({ chosen: true, requestedAt: "2026-12-10T10:00:00.000Z" }))).toEqual({
    chosen: true,
    requestedAt: "2026-12-10T10:00:00.000Z",
  });
  expect(parseCustomDesign(null)).toEqual({ chosen: false, requestedAt: null });
  expect(parseCustomDesign("{oops")).toEqual({ chosen: false, requestedAt: null });
  expect(parseCustomDesign(JSON.stringify({ chosen: "yes", requestedAt: 5 }))).toEqual({ chosen: false, requestedAt: null });
});
