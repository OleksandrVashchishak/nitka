"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CabinetNavIcon } from "@/components/cabinet-nav-icons";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { usePresence } from "@/hooks/use-presence";
import { useAuthStore } from "@/lib/auth-store";

export function CabinetProfileMenu({ initials }: { initials: string }) {
  const [open, setOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { mounted: menuMounted, closing: menuClosing } = usePresence(open);
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  async function onLogout() {
    setLogoutBusy(true);
    await logout();
    router.replace("/login");
  }

  return (
    <div className="cabinet-profile-wrap" ref={wrapRef}>
      <button
        type="button"
        className="cabinet-profile"
        aria-label="Меню профілю"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="cabinet-profile-avatar">{initials}</span>
        <svg
          className={`cabinet-profile-chevron${open ? " is-open" : ""}`}
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
          aria-hidden
        >
          <path
            d="M1 1.25 5 4.75 9 1.25"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {menuMounted ? (
        <div
          className={menuClosing ? "cabinet-profile-menu motion-closing" : "cabinet-profile-menu"}
          role="menu"
          aria-label="Профіль"
        >
          <Link
            href="/settings"
            role="menuitem"
            className="cabinet-profile-menu-item"
            onClick={() => setOpen(false)}
          >
            <CabinetNavIcon name="settings" size={20} />
            Налаштування
          </Link>
          <Link
            href="/support"
            role="menuitem"
            className="cabinet-profile-menu-item"
            onClick={() => setOpen(false)}
          >
            <CabinetNavIcon name="support" size={20} />
            Підтримка
          </Link>
          <Link
            href="/feedback"
            role="menuitem"
            className="cabinet-profile-menu-item"
            onClick={() => setOpen(false)}
          >
            <CabinetNavIcon name="feedback" size={20} />
            Відгуки та пропозиції
          </Link>
          <button
            type="button"
            role="menuitem"
            className="cabinet-profile-menu-item is-logout"
            onClick={() => {
              setOpen(false);
              setLogoutOpen(true);
            }}
          >
            <CabinetNavIcon name="logout" size={20} />
            Вийти з акаунту
          </button>
        </div>
      ) : null}

      <DeleteConfirmModal
        open={logoutOpen}
        title="Вийти з акаунту?"
        description="Ви впевнені, що хочете вийти з акаунту?"
        confirmLabel="Так, вийти"
        loading={logoutBusy}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => void onLogout()}
      />
    </div>
  );
}
