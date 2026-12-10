import type { PlanFlatGuest, PlanTable } from "@/lib/seating-plan";

import { splitSuggested } from "./seat-pick-suggest";

const guest = (key: string, clusterKey: string | null = null) => ({ key, clusterKey, name: key }) as unknown as PlanFlatGuest;
const table = { id: "t1", seats: [{ id: "s1", guestKey: "anna" }, { id: "s2", guestKey: null }] } as unknown as PlanTable;
const rootOf = (g: PlanFlatGuest) => g.clusterKey;

describe("splitSuggested", () => {
  it("зверху — гості з групи тих, хто вже сидить за столом, разом із ланцюжком", () => {
    const guests = [guest("ivan"), guest("olha", "c1"), guest("petro", "c1"), guest("mark")];
    const { suggested, others } = splitSuggested(
      guests,
      table,
      { anna: "g1", olha: "g1", petro: null, ivan: "g2", mark: null },
      rootOf,
    );
    expect(suggested.map((g) => g.key)).toEqual(["olha", "petro"]);
    expect(others.map((g) => g.key)).toEqual(["ivan", "mark"]);
  });

  it("порожній стіл — без підказок", () => {
    const empty = { id: "t2", seats: [{ id: "s1", guestKey: null }] } as unknown as PlanTable;
    const guests = [guest("ivan")];
    expect(splitSuggested(guests, empty, { ivan: "g1" }, rootOf).suggested).toEqual([]);
  });
});
