"use client";

import { Button } from "@/components/ui/button";
import { CabinetOverlay } from "@/components/ui/cabinet-overlay";
import { useAuthStore } from "@/lib/auth-store";
import { getHomePath } from "@/lib/routes";

type AppSoonModalProps = {
  open: boolean;
  onClose: () => void;
};

/**
 * Поки застосунку немає в сторах, кнопка «Скачати» відкриває це вікно.
 * Коли з'являться посилання на App Store / Google Play — кнопка вестиме туди.
 */
export function AppSoonModal({ open, onClose }: AppSoonModalProps) {
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const loggedIn = Boolean(hydrated && user);

  return (
    <CabinetOverlay
      open={open}
      onClose={onClose}
      title="Скоро в App Store і Google Play"
      variant="confirm"
      width={520}
      mobileVariant="center"
      footer={
        <>
          <Button
            type="button"
            tone="ghost"
            size="m"
            className="cabinet-confirm-modal__cancel"
            onClick={onClose}
          >
            Зрозуміло
          </Button>
          <Button
            href={loggedIn && user ? getHomePath(user.role) : "/register"}
            tone="ink"
            size="m"
            className="cabinet-confirm-modal__confirm"
          >
            {loggedIn ? "Перейти в кабінет" : "Почати на сайті"}
          </Button>
        </>
      }
    >
      <p className="cabinet-confirm-modal__text">
        Мобільний застосунок готується до публікації. А поки плануй на сайті —
        усе, що додаси, буде й у застосунку, щойно він вийде.
      </p>
    </CabinetOverlay>
  );
}
