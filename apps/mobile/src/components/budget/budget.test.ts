import type { BudgetItem } from "@/lib/budget-api";

import {
  categoryName,
  budgetTotals,
  emptyForm,
  EMPTY_FILTERS,
  filterRows,
  filterSums,
  formatMoney,
  formFromRow,
  payerBody,
  saveBody,
  toRows,
  validateForm,
  vendorDuplicateWarning,
} from "./budget";

const item = (patch: Partial<BudgetItem>): BudgetItem => ({
  id: "1",
  category: "venue",
  title: "Садиба",
  estimated: 90_000,
  actual: 0,
  paid: false,
  notes: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  ...patch,
});

const vendors = [{ id: "v1", name: "Садиба Липи" }] as unknown as Parameters<typeof saveBody>[1];

const rows = toRows([
  item({ actual: 45_000 }),
  item({
    id: "2",
    category: "attire",
    title: "Сукня",
    estimated: 32_000,
    actual: 32_000,
    paid: true,
    notes: "payer:owner currency:UAH",
    createdAt: "2026-02-01T00:00:00.000Z",
  }),
]);

describe("budget", () => {
  it("counts totals with partial payments", () => {
    expect(budgetTotals(rows)).toEqual({ current: 122_000, spent: 77_000, plannedLeft: 45_000 });
    expect(filterSums(rows).payer.owner).toBe(32_000);
    expect(filterSums(rows).category.team).toBe(90_000);
  });

  it("filters and sorts", () => {
    expect(filterRows(rows, EMPTY_FILTERS, "recent").map((r) => r.id)).toEqual(["2", "1"]);
    expect(filterRows(rows, { ...EMPTY_FILTERS, status: "unpaid" }, "amount").map((r) => r.id)).toEqual(["1"]);
  });

  it("formats both currencies", () => {
    expect(formatMoney(41_000, "UAH").replace(/\s/g, " ")).toBe("41 000 ₴");
    expect(formatMoney(41_000, "USD").replace(/\s/g, " ")).toBe("$1 000");
  });

  it("validates the form in the web order", () => {
    const form = emptyForm("UAH");
    const filled = { ...form, title: "Торт", amount: "10" };
    expect(validateForm(form)).toBe("Вкажи, що оплатили");
    expect(validateForm({ ...form, title: "Торт" })).toBe("Вкажи суму");
    expect(validateForm(filled)).toBe("Обери статус");
    expect(validateForm({ ...filled, status: "paid", category: "team" })).toBe("Обери підрядника");
  });

  it("builds the request body and converts USD", () => {
    const body = saveBody(
      { ...emptyForm("USD"), title: " Зал ", amount: "1 00,4", status: "paid", category: "team", vendorId: "v1" },
      vendors,
    );
    expect(body).toMatchObject({ title: "Зал", estimated: 4116, actual: 4116, paid: true, category: "team@vendors" });
    expect(body.notes).toBe(`payer:couple currency:USD vendor:${encodeURIComponent("Садиба Липи")}`);
  });

  it("maps old and new categories onto the task categories", () => {
    const cats = toRows([
      item({ id: "a", category: "venue" }),
      item({ id: "b", category: "attire" }),
      item({ id: "c", category: "print" }),
      item({ id: "d", category: "ceremony@other" }),
    ]).map((row) => row.uiCategory);
    expect(cats).toEqual(["team", "looks", "guests", "ceremony"]);
    expect(categoryName("team")).toBe("Підрядники");
  });

  it("keeps an expense without a category instead of filing it under «Інше»", () => {
    const body = saveBody({ ...emptyForm("UAH"), title: "Таксі", amount: "200", status: "paid" }, vendors);
    expect(body.category).toBe("none");
    const [row] = toRows([item({ category: "none", title: "Таксі до салону" })]);
    expect(row.uiCategory).toBeNull();
    expect(formFromRow(row, vendors).category).toBe("");
  });

  it("restores the form from a row", () => {
    const [row] = toRows([item({ externalVendorId: "v1" })]);
    expect(formFromRow(row, vendors)).toMatchObject({
      vendorId: "v1",
      payer: "couple",
      amount: "90000",
      status: "planned",
    });
  });

  it("warns about an auto-synced vendor expense, except for itself", () => {
    const synced = [item({ externalVendorId: "v1" })];
    const form = { ...emptyForm("UAH"), category: "team" as const, vendorId: "v1" };
    expect(vendorDuplicateWarning(form, vendors, synced)).toContain("«Садиба Липи»");
    expect(vendorDuplicateWarning({ ...form, editingId: "1" }, vendors, synced)).toBeNull();
  });

  it("skips an unchanged payer", () => {
    expect(payerBody(rows[1], "owner")).toBeNull();
    expect(payerBody(rows[1], "partner")).toEqual({ notes: "payer:partner currency:UAH" });
  });
});
