import { clampPan, clampZoom, fitView, truncateText, wrapText } from "./plan-canvas-geometry";

// 1 символ = 1 одиниця ширини
const measure = (s: string) => s.length;

test("fitView вписує план і не збільшує понад 1:1", () => {
  expect(fitView({ width: 400, height: 400 }, { width: 800, height: 400 })).toEqual({ scale: 0.5, x: 0, y: 100 });
  expect(fitView({ width: 400, height: 400 }, { width: 200, height: 100 })).toEqual({ scale: 1, x: 100, y: 150 });
});

test("clampZoom тримає 1…4", () => {
  expect(clampZoom(0.5)).toBe(1);
  expect(clampZoom(9)).toBe(4);
});

test("clampPan: маленький план по центру, великий — без порожнього поля біля краю", () => {
  // план 200 у області 400, вписаний зі зсувом 100 → без зуму зсув 0
  expect(clampPan(50, 100, 200, 400)).toBe(0);
  // план 800 у області 400, вписаний з 0: зсув від -400 до 0
  expect(clampPan(30, 0, 800, 400)).toBeCloseTo(0);
  expect(clampPan(-999, 0, 800, 400)).toBe(-400);
  expect(clampPan(-120, 0, 800, 400)).toBe(-120);
});

test("truncateText обрізає з трикрапкою", () => {
  expect(truncateText("Оля", 10, measure)).toBe("Оля");
  expect(truncateText("Олександра", 5, measure)).toBe("Олек…");
});

test("wrapText переносить по словах і обрізає останній рядок", () => {
  expect(wrapText("Анна Коваль", 6, 2, measure)).toEqual(["Анна", "Коваль"]);
  expect(wrapText("Анна Марія Коваль", 6, 2, measure)).toEqual(["Анна", "Марія…"]);
  expect(wrapText("Ян Бо", 10, 2, measure)).toEqual(["Ян Бо"]);
});
