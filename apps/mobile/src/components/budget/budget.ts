// Логіка сторінки «Бюджет» (крок 2.5) — чисті функції з budget-page.tsx вебу: рядки, суми,
// фільтри, сортування, нотатки (платник / валюта / підрядник), форма й тіло запиту.
import {
  formCategorySlug,
  PLAN_CATEGORY_OPTIONS,
  planCategoryLabel,
  planCategoryOf,
  type FormCategory,
} from "@/components/checklist/checklist";
import type { BudgetItem } from "@/lib/budget-api";
import { NO_CATEGORY_SLUG } from "@/lib/cabinet-categories";
import type { ExternalVendor } from "@/lib/dashboard-api";
import { matchesSearch } from "@/lib/list-search";
import { uaNameGenitive } from "@/lib/ua-name-case";

/** Той самий тимчасовий курс, що у вебі (budget-page.tsx, USD_RATE). */
export const USD_RATE = 41;

export type Currency = "UAH" | "USD";
export type FormPayer = "owner" | "partner" | "couple" | "parents_owner" | "parents_partner";
export type Payer = FormPayer | "unknown" | "other";
export type SortMode = "recent" | "amount" | "alpha";
export type BudgetFilters = {
  status: "all" | "paid" | "unpaid";
  category: "all" | FormCategory;
  payer: "all" | Payer;
};
export type BudgetRowData = BudgetItem & { uiCategory: FormCategory | null; payer: Payer; amount: number };

export const EMPTY_FILTERS: BudgetFilters = { status: "all", category: "all", payer: "all" };

export const SORT_OPTIONS: readonly { value: SortMode; label: string }[] = [
  { value: "recent", label: "Недавно додані зверху" },
  { value: "amount", label: "За сумою" },
  { value: "alpha", label: "За алфавітом" },
];

/** Порядок платників у фільтрі */
export const FILTER_PAYERS: readonly FormPayer[] = ["couple", "owner", "partner", "parents_owner", "parents_partner"];
/** Порядок платників у меню рядка й у формі */
export const MENU_PAYERS: readonly FormPayer[] = ["owner", "partner", "couple", "parents_owner", "parents_partner"];

export function payerLabels(ownerName: string, partnerName: string): Record<Payer, string> {
  return {
    couple: "Обоє",
    owner: ownerName,
    partner: partnerName,
    parents_owner: `Батьки ${uaNameGenitive(ownerName)}`,
    parents_partner: `Батьки ${uaNameGenitive(partnerName)}`,
    unknown: "Ніхто",
    other: "Хтось інший",
  };
}

export function parsePayer(notes: string | null): Payer {
  const value = notes?.match(/payer:([a-z_]+)/)?.[1] ?? "";
  if (value === "unknown" || value === "other" || (MENU_PAYERS as readonly string[]).includes(value)) {
    return value as Payer;
  }
  return "unknown";
}

export function parseCurrency(notes: string | null): Currency {
  return notes?.includes("currency:USD") ? "USD" : "UAH";
}

export function parseVendorName(notes: string | null): string {
  const raw = notes?.match(/vendor:([^\s]+)/)?.[1];
  if (!raw) return "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function buildNotes({ payer, vendor, currency }: { payer: Payer; vendor?: string; currency: Currency }) {
  const parts = [`payer:${payer}`, `currency:${currency}`];
  if (vendor) parts.push(`vendor:${encodeURIComponent(vendor)}`);
  return parts.join(" ");
}

export function itemAmount(item: BudgetItem) {
  if (item.paid) return item.actual || item.estimated;
  return item.estimated || item.actual;
}

/** Уже сплачено (повністю або завдаток у витрати з «Підрядників»). */
function itemPaidAmount(item: BudgetItem) {
  if (item.paid) return item.actual || item.estimated;
  return item.actual || 0;
}

/** Ще до сплати: план мінус завдаток. */
function itemRemainingAmount(item: BudgetItem) {
  if (item.paid) return 0;
  return Math.max(0, (item.estimated || 0) - (item.actual || 0));
}

export function formatMoney(value: number, currency: Currency) {
  const amount = currency === "USD" ? value / USD_RATE : value;
  const formatted = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 0 }).format(Math.round(amount));
  return currency === "USD" ? `$${formatted}` : `${formatted} ₴`;
}

/** Категорії ті самі, що на Завданнях (блоки розумного планування + «Інше»). */
export function categoryName(id: FormCategory) {
  return planCategoryLabel(id);
}


function rowCategory(item: Pick<BudgetItem, "category" | "title">): FormCategory | null {
  if (item.category.trim().toLowerCase() === NO_CATEGORY_SLUG) return null;
  return planCategoryOf(item.category, item.title);
}

/** Категорія, для якої у формі обирають підрядника (у вебі — «Підрядники» кабінету). */
export const VENDOR_CATEGORY: FormCategory = "team";

export function toRows(items: readonly BudgetItem[]): BudgetRowData[] {
  return items.map((item) => ({
    ...item,
    uiCategory: rowCategory(item),
    payer: parsePayer(item.notes),
    amount: itemAmount(item),
  }));
}

function sum(rows: readonly BudgetRowData[], pick: (row: BudgetRowData) => number) {
  return rows.reduce((total, row) => total + pick(row), 0);
}

/** Три картки зверху */
export function budgetTotals(rows: readonly BudgetRowData[]) {
  return {
    current: sum(rows, (r) => r.amount),
    spent: sum(rows, itemPaidAmount),
    plannedLeft: sum(rows, itemRemainingAmount),
  };
}

/** Суми біля пунктів фільтрів */
export function filterSums(rows: readonly BudgetRowData[]) {
  const totals = budgetTotals(rows);
  const all = totals.current;
  const by = <K extends string>(keys: readonly K[], pick: (row: BudgetRowData) => string) =>
    Object.fromEntries(keys.map((key) => [key, sum(rows.filter((r) => pick(r) === key), (r) => r.amount)])) as Record<
      K,
      number
    >;
  return {
    status: { all, paid: totals.spent, unpaid: totals.plannedLeft },
    category: { all, ...by(PLAN_CATEGORY_OPTIONS.map((c) => c.value), (r) => r.uiCategory ?? "") },
    payer: { all, ...by(FILTER_PAYERS, (r) => r.payer) },
  };
}

export function activeFilterCount(filters: BudgetFilters) {
  return Object.values(filters).filter((value) => value !== "all").length;
}

function sortRows(rows: BudgetRowData[], mode: SortMode) {
  return rows.sort((a, b) => {
    if (mode === "alpha") return a.title.localeCompare(b.title, "uk");
    if (mode === "amount") return b.amount - a.amount;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function filterRows(rows: readonly BudgetRowData[], filters: BudgetFilters, mode: SortMode) {
  return sortRows(
    rows.filter(
      (row) =>
        (filters.status === "all" || row.paid === (filters.status === "paid")) &&
        (filters.category === "all" || row.uiCategory === filters.category) &&
        (filters.payer === "all" || row.payer === filters.payer),
    ),
    mode,
  );
}

/** Мобільний пошук: по всьому списку, без фільтрів. */
export function searchRows(rows: readonly BudgetRowData[], term: string, mode: SortMode) {
  if (!term) return [];
  return sortRows(
    rows.filter((row) => matchesSearch(row.title, term)),
    mode,
  );
}

export type BudgetFormState = {
  editingId: string | null;
  title: string;
  amount: string;
  currency: Currency;
  category: FormCategory | "";
  vendorId: string;
  status: "planned" | "paid" | "";
  payer: FormPayer;
};

export function emptyForm(currency: Currency): BudgetFormState {
  return { editingId: null, title: "", amount: "", currency, category: "", vendorId: "", status: "", payer: "couple" };
}

export function formFromRow(row: BudgetRowData, vendors: readonly ExternalVendor[]): BudgetFormState {
  const currency = parseCurrency(row.notes);
  const vendorName = parseVendorName(row.notes);
  const vendor = vendors.find(
    (v) => (row.externalVendorId != null && v.id === row.externalVendorId) || v.name === vendorName,
  );
  return {
    editingId: row.id,
    title: row.title,
    amount: String(Math.round(currency === "USD" ? row.amount / USD_RATE : row.amount)),
    currency,
    category: row.uiCategory ?? "",
    vendorId: vendor?.id ?? "",
    status: row.paid ? "paid" : "planned",
    payer: row.payer === "unknown" || row.payer === "other" ? "couple" : row.payer,
  };
}

function parseAmount(value: string) {
  return Number(value.replace(/\s/g, "").replace(",", "."));
}

/** Тексти — з onSave вебу; підрядника веб вимагає через `required` у списку. */
export function validateForm(form: BudgetFormState): string | null {
  if (form.title.trim().length < 2) return "Вкажи, що оплатили";
  const raw = parseAmount(form.amount);
  if (!Number.isFinite(raw) || raw <= 0) return "Вкажи суму";
  if (!form.status) return "Обери статус";
  if (form.category === VENDOR_CATEGORY && !form.vendorId) return "Обери підрядника";
  return null;
}

export function saveBody(form: BudgetFormState, vendors: readonly ExternalVendor[]) {
  const raw = parseAmount(form.amount);
  const uah = Math.round(form.currency === "USD" ? raw * USD_RATE : raw);
  const paid = form.status === "paid";
  return {
    title: form.title.trim(),
    category: form.category ? formCategorySlug(form.category) : NO_CATEGORY_SLUG,
    estimated: uah,
    actual: paid ? uah : 0,
    paid,
    notes: buildNotes({
      payer: form.payer,
      vendor: vendors.find((v) => v.id === form.vendorId)?.name,
      currency: form.currency,
    }),
  };
}

/** Попередження, коли витрата цього підрядника вже синхронізована з «Підрядників». */
export function vendorDuplicateWarning(
  form: BudgetFormState,
  vendors: readonly ExternalVendor[],
  items: readonly BudgetItem[],
): string | null {
  if (form.category !== VENDOR_CATEGORY || !form.vendorId) return null;
  const vendor = vendors.find((v) => v.id === form.vendorId);
  const existing = items.find((item) => item.externalVendorId === form.vendorId && item.id !== form.editingId);
  if (!vendor || !existing) return null;
  const raw = parseAmount(form.amount);
  let money = formatMoney(itemAmount(existing), form.currency);
  if (Number.isFinite(raw) && raw > 0) {
    money = form.currency === "USD" ? `$${Math.round(raw)}` : `${Math.round(raw)} ₴`;
  }
  return `Витрату ${money} по категорії підрядників «${vendor.name}» уже було раніше автоматично внесено з вкладки «Підрядники». Хочете все одно зберегти цю витрату?`;
}

export function togglePaidBody(item: BudgetItem) {
  return { paid: !item.paid, actual: !item.paid ? item.estimated || item.actual : item.actual };
}

/** Зміна «Хто оплачує» з меню; той самий платник — нічого не робимо. */
export function payerBody(row: BudgetRowData, payer: FormPayer) {
  if (row.payer === payer) return null;
  return {
    notes: buildNotes({ payer, vendor: parseVendorName(row.notes) || undefined, currency: parseCurrency(row.notes) }),
  };
}
