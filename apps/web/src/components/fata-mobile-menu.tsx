"use client";

import Link from "next/link";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { getHomePath } from "@/lib/routes";
import { Button } from "@/components/ui/button";
import { IconClose } from "@/components/icon-close";
import "@/styles/shell/mobile-menu.scss";

export const FATA_NAV = [
  { href: "/vesilnyy-plan", label: "Завдання" },
  { href: "/vesilnyy-sayt", label: "Сайт-запрошення" },
  { href: "/rozsadka-gostey", label: "Розсадка" },
  { href: "/pidryadnyky", label: "Підрядники" },
  { href: "/vesilnyy-byudzhet", label: "Бюджет" },
  { href: "/spysok-gostey", label: "Гості" },
  { href: "/plan-dnya", label: "План дня" },
  { href: "/blog", label: "Ідеї" },
] as const;

/** Мобільне меню: назви й порядок із макета, вони довші за пункти шапки. */
const MOBILE_NAV = [
  { href: "/vesilnyy-plan", label: "Чеклісти" },
  { href: "/rozsadka-gostey", label: "Конструктор розсадки" },
  { href: "/vesilnyy-byudzhet", label: "Бюджет" },
  { href: "/vesilnyy-sayt", label: "Сайт-запрошення" },
  { href: "/spysok-gostey", label: "Список гостей" },
  { href: "/pidryadnyky", label: "Підрядники" },
  { href: "/plan-dnya", label: "План дня" },
  { href: "/blog", label: "Ідеї" },
] as const;

export function FataMobileMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const loggedIn = Boolean(hydrated && user);

  return createPortal(
    <>
      <button
        type="button"
        className="fata-drawer-scrim"
        aria-label="Закрити меню"
        onClick={onClose}
      />
      <aside className="fata-drawer" role="dialog" aria-modal="true" aria-label="Меню">
        <div className="fata-drawer-head">
          <Link href="/" className="fata-drawer-logo" onClick={onClose}>
            <img src="/landing/logo-foot.svg" alt="fata.studio" width={148} height={32} />
          </Link>
          <button type="button" className="fata-drawer-close" aria-label="Закрити" onClick={onClose}>
            <IconClose />
          </button>
        </div>

        <nav className="fata-drawer-nav">
          {MOBILE_NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "is-active" : undefined}
                onClick={onClose}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="fata-drawer-cta">
          {loggedIn ? (
            <>
              <Button
                type="button"
                tone="ghost"
                size="l"
                fullWidth
                onClick={() => {
                  onClose();
                  void logout();
                }}
              >
                Вийти
              </Button>
              <Button
                href={getHomePath(user?.role)}
                tone="light"
                size="l"
                fullWidth
                onClick={onClose}
              >
                Кабінет
              </Button>
            </>
          ) : (
            <>
              <Button href="/login" tone="ghost" size="l" fullWidth onClick={onClose}>
                Увійти
              </Button>
              <Button href="/register" tone="light" size="l" fullWidth onClick={onClose}>
                Розпочати
              </Button>
            </>
          )}
        </div>
      </aside>
    </>,
    document.body,
  );
}
