import type { ExternalVendor } from "@/lib/dashboard-api";

import {
  dialNumber,
  emptyForm,
  formFromVendor,
  planDraft,
  saveBody,
  togglePlanSlug,
  validateForm,
  vendorRows,
  vendorStats,
} from "./vendors";

const vendor = (patch: Partial<ExternalVendor>) =>
  ({ id: "v1", name: "Ліля", category: "photo", stage: "SAVED", phone: null, website: null, quotedPrice: null, notes: null, ...patch }) as ExternalVendor;

describe("vendors", () => {
  it("puts booked first, then added vendors, then empty types, and counts bookings", () => {
    const rows = vendorRows({
      plan: ["venue", "photo"],
      manual: [vendor({ stage: "CHOSEN", quotedPrice: 500 }), vendor({ id: "v2", category: "dj" })],
    });
    expect(rows.map((row) => row.key)).toEqual(["v1", "v2", "type-venue"]);
    expect(rows[0]).toMatchObject({ booked: true, contactLabel: "Телефон", contact: "—", deposit: "—" });
    expect(rows[0].kind === "vendor" && rows[0].balance).toContain("500");
    expect(vendorStats(rows)).toEqual({ total: 3, booked: 1, notBooked: 2 });
  });

  it("keeps types with a vendor checked in the plan", () => {
    const locked = new Set(["photo"]);
    expect(planDraft(["venue"], locked)).toEqual(["venue", "photo"]);
    expect(togglePlanSlug(["venue", "photo"], "photo", locked)).toEqual(["venue", "photo"]);
    expect(togglePlanSlug(["venue", "photo"], "venue", locked)).toEqual(["photo"]);
  });

  it("validates required fields", () => {
    expect(validateForm(emptyForm())).toBe("Обери тип підрядника");
    expect(validateForm(emptyForm("dj"))).toBe("Вкажи імʼя підрядника");
    expect(validateForm({ ...emptyForm("other"), name: "А" })).toBe("Вкажи назву типу підрядника");
    expect(validateForm({ ...emptyForm("dj"), name: "А" })).toBeNull();
  });

  it("sends money only for booked vendors and reads it back", () => {
    const form = {
      ...emptyForm("dj"),
      name: " DJ ",
      deposit: "1 000",
      balance: "2500,5",
      contactMethod: "telegram" as const,
      website: "@dj",
    };
    expect(saveBody(form)).toMatchObject({ name: "DJ", stage: "SAVED", quotedPrice: null, phone: undefined, website: "@dj" });
    const body = saveBody({ ...form, booked: true });
    expect(body).toMatchObject({ stage: "CHOSEN", quotedPrice: 2500.5 });
    expect(formFromVendor(vendor({ ...body, phone: null, id: "v9" }))).toMatchObject({
      editingId: "v9",
      booked: true,
      deposit: "1000",
      balance: "2500.5",
      contactMethod: "telegram",
    });
  });

  it("dials only real phone numbers", () => {
    expect(dialNumber(vendor({ phone: "+38 (067) 111-22-33" }))).toBe("+380671112233");
    expect(dialNumber(vendor({ phone: "@nick1234567" }))).toBeNull();
    expect(dialNumber(vendor({}))).toBeNull();
  });
});
