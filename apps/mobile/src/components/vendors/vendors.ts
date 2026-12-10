// Логіка сторінки «Мої підрядники» (у вебі — всередині couple-my-vendors-page.tsx):
// рядки списку, лічильники, план типів, форма й тіло запиту.
import type { ExternalVendor, VendorPipeline, VendorPipelineStage } from "@/lib/dashboard-api";
import {
  formatVendorMoney,
  parseVendorMeta,
  resolveVendorCategoryEntry,
  serializeVendorMeta,
  VENDOR_CONTACT_METHODS,
  vendorManagerCategoryLabel,
  type VendorContactMethod,
  type VendorCurrency,
  type VendorMeta,
} from "@/lib/vendor-manager";

export type VendorListRow =
  | { kind: "empty"; key: string; slug: string; title: string }
  | {
      kind: "vendor";
      key: string;
      vendor: ExternalVendor;
      title: string;
      booked: boolean;
      contactLabel: string;
      contact: string;
      balance: string;
      deposit: string;
    };

export type VendorForm = {
  editingId: string | null;
  category: string;
  customLabel: string;
  name: string;
  contactMethod: VendorContactMethod;
  phone: string;
  website: string;
  booked: boolean;
  deposit: string;
  depositCurrency: VendorCurrency;
  balance: string;
  balanceCurrency: VendorCurrency;
};

export function emptyForm(category = ""): VendorForm {
  return {
    editingId: null,
    category,
    customLabel: "",
    name: "",
    contactMethod: "phone",
    phone: "",
    website: "",
    booked: false,
    deposit: "",
    depositCurrency: "UAH",
    balance: "",
    balanceCurrency: "UAH",
  };
}

function contactValue(vendor: ExternalVendor, meta: VendorMeta) {
  const method = meta.contactMethod ?? "phone";
  if (method === "instagram") {
    const handle = vendor.website?.replace(/^https?:\/\//, "") || vendor.phone;
    if (!handle) return "—";
    return handle.startsWith("@") ? handle : `@${handle}`;
  }
  if (method === "email" || method === "telegram") return vendor.website || vendor.phone || "—";
  return vendor.phone || vendor.website || "—";
}

/** Підпис над контактом у картці: у формі спосіб «Телефоном», а тут — просто «Телефон». */
function contactLabel(method: VendorContactMethod) {
  if (method === "phone") return "Телефон";
  return VENDOR_CONTACT_METHODS.find((m) => m.id === method)?.label ?? "Контакти";
}

function vendorRow(vendor: ExternalVendor): VendorListRow {
  const meta = parseVendorMeta(vendor.notes);
  const booked = vendor.stage === "CHOSEN";
  const method = meta.contactMethod ?? "phone";
  return {
    kind: "vendor",
    key: vendor.id,
    vendor,
    title: vendor.category === "other" && meta.customLabel ? meta.customLabel : vendorManagerCategoryLabel(vendor.category),
    booked,
    contactLabel: contactLabel(method),
    contact: contactValue(vendor, meta),
    balance: booked ? formatVendorMoney(meta.balance ?? vendor.quotedPrice, meta.balanceCurrency) : "—",
    deposit: booked ? formatVendorMoney(meta.deposit, meta.depositCurrency) : "—",
  };
}

/** Спершу заброньовані, далі додані без броні, далі типи без підрядника; всередині — порядок плану. */
export function vendorRows({ plan, manual }: VendorPipeline): VendorListRow[] {
  const slugs = [...new Set([...plan, ...manual.map((v) => v.category)])];
  const rows = slugs.flatMap((slug): VendorListRow[] => {
    const vendors = manual.filter((v) => v.category === slug);
    if (vendors.length) return vendors.map(vendorRow);
    return [{ kind: "empty", key: `type-${slug}`, slug, title: resolveVendorCategoryEntry(slug).name }];
  });
  const rank = (row: VendorListRow) => (row.kind === "empty" ? 2 : row.booked ? 0 : 1);
  return rows.sort((a, b) => rank(a) - rank(b));
}

/** Заплановані типи без підрядника теж «не заброньовані». */
export function vendorStats(rows: readonly VendorListRow[]) {
  const booked = rows.filter((row) => row.kind === "vendor" && row.booked).length;
  return { total: rows.length, booked, notBooked: rows.length - booked };
}

/** Типи з доданим підрядником не можна зняти, доки його не видалено. */
export function lockedSlugs(manual: readonly ExternalVendor[]) {
  return new Set(manual.map((v) => v.category));
}

export function planDraft(plan: readonly string[], locked: ReadonlySet<string>) {
  return [...new Set([...plan, ...locked])];
}

export function togglePlanSlug(draft: readonly string[], slug: string, locked: ReadonlySet<string>) {
  if (locked.has(slug)) return [...draft];
  return draft.includes(slug) ? draft.filter((s) => s !== slug) : [...draft, slug];
}

/** Куди пишеться поле контакту для способу спілкування. */
export function contactField(method: VendorContactMethod): "phone" | "website" {
  return method === "instagram" || method === "email" || method === "telegram" ? "website" : "phone";
}

export function formFromVendor(vendor: ExternalVendor): VendorForm {
  const meta = parseVendorMeta(vendor.notes);
  const balance = meta.balance ?? vendor.quotedPrice;
  return {
    editingId: vendor.id,
    category: vendor.category,
    customLabel: meta.customLabel ?? "",
    name: vendor.name,
    contactMethod: meta.contactMethod ?? "phone",
    phone: vendor.phone ?? "",
    website: vendor.website ?? "",
    booked: vendor.stage === "CHOSEN",
    deposit: meta.deposit != null ? String(meta.deposit) : "",
    depositCurrency: meta.depositCurrency ?? "UAH",
    balance: balance != null ? String(balance) : "",
    balanceCurrency: meta.balanceCurrency ?? "UAH",
  };
}

export function validateForm(form: VendorForm): string | null {
  if (!form.category) return "Обери тип підрядника";
  if (!form.name.trim()) return "Вкажи імʼя підрядника";
  if (form.category === "other" && !form.customLabel.trim()) return "Вкажи назву типу підрядника";
  return null;
}

/** Цифрова клавіатура телефона дає кому й пробіли, а не лише цифри. */
function parseAmount(value: string) {
  const amount = Number(value.replace(/\s/g, "").replace(",", "."));
  return value.trim() && Number.isFinite(amount) ? amount : null;
}

export function saveBody(form: VendorForm) {
  const balance = form.booked ? parseAmount(form.balance) : null;
  const stage: VendorPipelineStage = form.booked ? "CHOSEN" : "SAVED";
  return {
    name: form.name.trim(),
    category: form.category,
    phone: form.phone.trim() || undefined,
    website: form.website.trim() || undefined,
    quotedPrice: balance,
    notes:
      serializeVendorMeta({
        contactMethod: form.contactMethod,
        deposit: form.booked ? parseAmount(form.deposit) : null,
        depositCurrency: form.depositCurrency,
        balance,
        balanceCurrency: form.balanceCurrency,
        customLabel: form.category === "other" ? form.customLabel : null,
      }) ?? undefined,
    stage,
  };
}

/** Номер для «Подзвонити» / «Написати SMS»: лише цифри й «+»; нікнейми не рахуються. */
export function dialNumber(vendor: ExternalVendor) {
  const raw = (vendor.phone ?? "").trim();
  if (!/^\+?[\d\s()-]+$/.test(raw)) return null;
  const number = raw.replace(/[^\d+]/g, "");
  return number.replace(/\D/g, "").length >= 7 ? number : null;
}
