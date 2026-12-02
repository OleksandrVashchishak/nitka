"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CabinetNavIcon } from "@/components/cabinet-nav-icons";
import { CabinetMoreMenu } from "@/components/cabinet-more-menu";
import {
  OPEN_MORE_MENU_EVENT,
  isCabinetFullScreenRoute,
  isCabinetMoreRoute,
} from "@/lib/cabinet-more-menu";

const BOTTOM_TABS = [
  { href: "/dashboard", label: "Огляд", icon: "overview" },
  { href: "/checklist", label: "Завдання", icon: "tasks" },
  { href: "/guests", label: "Гості", icon: "guests" },
  { href: "/budget", label: "Бюджет", icon: "budget" },
] as const;

function isTabActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function CabinetBottomNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onOpen = () => setMoreOpen(true);
    window.addEventListener(OPEN_MORE_MENU_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_MORE_MENU_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMoreOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  const onMoreRoute = isCabinetMoreRoute(pathname);
  const moreActive = moreOpen || onMoreRoute;
  // На сторінках з «Ще» меню немає; з'являється лише разом із відкритою шторкою «Ще»
  const navHidden = (onMoreRoute && !moreOpen) || isCabinetFullScreenRoute(pathname);

  return (
    <>
      <CabinetMoreMenu open={moreOpen} onClose={() => setMoreOpen(false)} />
      {navHidden ? null : (
      <nav className="cabinet-bottom-nav" aria-label="Основна навігація">
        {BOTTOM_TABS.map((tab) => {
          const active = !moreOpen && isTabActive(pathname, tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`cabinet-bottom-nav-item${active ? " is-active" : ""}`}
              aria-current={active ? "page" : undefined}
              onClick={() => setMoreOpen(false)}
            >
              <CabinetNavIcon name={tab.icon} size={24} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          className={`cabinet-bottom-nav-item${moreActive ? " is-active" : ""}`}
          aria-expanded={moreOpen}
          aria-controls="cabinet-more-menu"
          onClick={() => setMoreOpen((open) => !open)}
        >
          <CabinetNavIcon name="more" size={24} />
          <span>Ще</span>
        </button>
      </nav>
      )}
    </>
  );
}
