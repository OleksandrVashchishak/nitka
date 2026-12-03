import { notificationRoute } from "./notification-route";

describe("notificationRoute", () => {
  it("таби — без параметрів вебу", () => {
    expect(notificationRoute("/checklist")).toBe("/checklist");
    expect(notificationRoute("/checklist?due=overdue,this_week")).toBe("/checklist");
    expect(notificationRoute("/checklist?edit=abc")).toBe("/checklist");
    expect(notificationRoute("/guests?status=no_response")).toBe("/guests");
    expect(notificationRoute("/budget")).toBe("/budget");
  });

  it("розумне планування — окремий екран", () => {
    expect(notificationRoute("/checklist?smart=1")).toBe("/smart-planning");
  });

  it("розділи з «Ще»", () => {
    expect(notificationRoute("/my-vendors?vendor=1")).toBe("/my-vendors");
    expect(notificationRoute("/website/edit")).toBe("/website");
    expect(notificationRoute("/day-plan?share=1")).toBe("/day-plan");
    expect(notificationRoute("/settings?tab=profile&focus=date")).toBe("/settings/profile");
    expect(notificationRoute("/settings?tab=notifications")).toBe("/settings/notifications");
    expect(notificationRoute("/settings")).toBe("/settings");
    expect(notificationRoute("/feedback")).toBe("/feedback");
  });

  it("решта — Огляд", () => {
    expect(notificationRoute("/dashboard")).toBe("/");
    expect(notificationRoute("/unknown")).toBe("/");
    expect(notificationRoute("")).toBe("/");
  });
});
