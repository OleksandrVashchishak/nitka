import { isFormDirty } from "@/ui/form-dirty";

test("форма без змін — не брудна", () => {
  expect(isFormDirty({ title: "", amount: "" }, { title: "", amount: "" })).toBe(false);
});

test("будь-яке змінене поле робить форму брудною", () => {
  expect(isFormDirty({ title: "", amount: "" }, { title: "Торт", amount: "" })).toBe(true);
});
