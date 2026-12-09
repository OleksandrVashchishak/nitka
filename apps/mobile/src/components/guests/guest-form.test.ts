import { parsePartyId } from "@/lib/guest-party";
import type { Guest } from "@/lib/guests-api";

import {
  buildSavePlan,
  emptyCompanion,
  emptyForm,
  formFromGuest,
  patchCompanion,
  validateForm,
} from "./guest-form";

function guest(patch: Partial<Guest> & Pick<Guest, "id" | "name">): Guest {
  return {
    email: null,
    phone: null,
    side: "BRIDE",
    rsvpStatus: "PENDING",
    plusOne: false,
    plusOneName: null,
    plusOneAttending: null,
    allergies: null,
    notes: "invite:phone",
    inviteToken: "t",
    respondedAt: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...patch,
  };
}

test("новий гість без +1 — без групи, сторона за замовчуванням «Спільні»", () => {
  const plan = buildSavePlan({ ...emptyForm(), name: "  Олена Коваль " }, []);
  expect(plan.main.id).toBeNull();
  expect(plan.main.body).toMatchObject({ name: "Олена Коваль", rsvpStatus: "PENDING" });
  expect(plan.main.body.side).toBeUndefined();
  expect(plan.main.body.notes).toBe("invite:phone");
  expect(plan.extras).toEqual([]);
});

test("новий гість з +1 дитиною — обидва в одній групі, дитина з посадкою", () => {
  const child = patchCompanion({ ...emptyCompanion(), name: "Софійка" }, { isChild: true });
  const plan = buildSavePlan(
    { ...emptyForm(), name: "Олена", side: "GROOM", inviteStatus: "invited", method: "meet", companions: [child] },
    [],
  );
  const party = parsePartyId(plan.main.body.notes);
  expect(party).toBeTruthy();
  expect(plan.main.body.notes).toContain("[invited]");
  expect(plan.extras).toHaveLength(1);
  expect(plan.extras[0]?.id).toBeUndefined();
  expect(plan.extras[0]?.body.side).toBe("GROOM");
  expect(plan.extras[0]?.body.notes).toContain("[child]");
  expect(plan.extras[0]?.body.notes).toContain("need:kids_table");
  expect(parsePartyId(plan.extras[0]?.body.notes)).toBe(party);
  expect(plan.names).toEqual(["Олена", "Софійка"]);
});

test("редагування: головний — найстаріший у групі, решта — як +1", () => {
  const guests = [
    guest({ id: "b", name: "Андрій", notes: "invite:phone party:p1", createdAt: "2026-11-02T00:00:00.000Z" }),
    guest({ id: "a", name: "Марія", notes: "[invited] invite:phone party:p1", rsvpStatus: "YES", createdAt: "2026-11-01T00:00:00.000Z" }),
  ];
  const form = formFromGuest(guests[0]!, guests);
  expect(form.editingId).toBe("a");
  expect(form.name).toBe("Марія");
  expect(form.inviteStatus).toBe("invited");
  expect(form.companions.map((c) => [c.guestId, c.name])).toEqual([["b", "Андрій"]]);
});

test("прибраний з форми +1 лишається гостем, але відв'язується від групи", () => {
  const guests = [
    guest({ id: "a", name: "Марія", notes: "invite:phone party:p1", createdAt: "2026-11-01T00:00:00.000Z" }),
    guest({ id: "b", name: "Андрій", notes: "[child] invite:phone party:p1 need:high_chair", createdAt: "2026-11-02T00:00:00.000Z" }),
  ];
  const form = { ...formFromGuest(guests[0]!, guests), companions: [] };
  const plan = buildSavePlan(form, guests);
  expect(plan.main.id).toBe("a");
  expect(parsePartyId(plan.main.body.notes)).toBe("p1");
  expect(plan.detach).toHaveLength(1);
  expect(plan.detach[0]?.id).toBe("b");
  expect(parsePartyId(plan.detach[0]?.body.notes)).toBeNull();
  expect(plan.detach[0]?.body.notes).toContain("need:high_chair");
});

test("валідація імен як у вебі", () => {
  expect(validateForm({ ...emptyForm(), name: "О" })).toBe("name");
  expect(validateForm({ ...emptyForm(), name: "Олена", companions: [{ ...emptyCompanion(), name: "О" }] })).toBe("companionName");
  // порожній новий +1 не блокує збереження і не потрапляє у план
  const blank = { ...emptyForm(), name: "Олена", companions: [emptyCompanion()] };
  expect(validateForm(blank)).toBeNull();
  expect(buildSavePlan(blank, []).extras).toHaveLength(0);
  expect(validateForm({ ...emptyForm(), name: "Олена" })).toBeNull();
});

test("+1: дорослий скидає посадку, дитина отримує «За дитячий стіл»", () => {
  const child = patchCompanion(emptyCompanion(), { isChild: true });
  expect(child.childNeed).toBe("kids_table");
  expect(patchCompanion(child, { isChild: false }).childNeed).toBeNull();
});
