import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/cabinet-notifications", () => ({
  CabinetNotificationsBell: () => (
    <button type="button" aria-label="Сповіщення">
      bell
    </button>
  ),
}));

vi.mock("@/components/cabinet-profile-menu", () => ({
  CabinetProfileMenu: ({ initials }: { initials: string }) => (
    <button type="button" aria-label="Профіль">
      {initials}
    </button>
  ),
}));

import { CabinetPageHeader } from "@/components/cabinet-page-header";

afterEach(() => {
  cleanup();
});

describe("CabinetPageHeader", () => {
  it("renders title only when no account", () => {
    const { container } = render(<CabinetPageHeader title="Гості" />);
    expect(screen.getByRole("heading", { name: "Гості" })).toBeTruthy();
    expect(container.querySelector(".cabinet-tasks-top-actions")).toBeNull();
  });

  it("renders account cluster with desktop-only class by default", () => {
    const { container } = render(
      <CabinetPageHeader
        title="Завдання"
        initials="АК"
        actions={<button type="button">add</button>}
      />,
    );

    expect(screen.getByLabelText("Сповіщення")).toBeTruthy();
    expect(screen.getByLabelText("Профіль").textContent).toBe("АК");
    expect(screen.getByRole("button", { name: "add" })).toBeTruthy();
    expect(
      container.querySelector(
        ".cabinet-overview-actions.cabinet-tasks-desktop-actions",
      ),
    ).toBeTruthy();
  });

  it("keeps account visible on mobile when accountDesktopOnly is false", () => {
    const { container } = render(
      <CabinetPageHeader
        title="Налаштування"
        initials="АК"
        accountDesktopOnly={false}
      />,
    );

    const account = container.querySelector(".cabinet-overview-actions");
    expect(account?.className).not.toContain("cabinet-tasks-desktop-actions");
  });

  it("renders endActions inside account cluster", () => {
    render(
      <CabinetPageHeader
        title="Бюджет"
        initials="АК"
        endActions={<span>currency</span>}
      />,
    );
    expect(screen.getByText("currency")).toBeTruthy();
  });
});
