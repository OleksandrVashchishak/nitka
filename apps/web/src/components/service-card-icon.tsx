import { CabinetNavIcon } from "@/components/cabinet-nav-icons";

/** Іконка картки на сервісній сторінці: «Завдання» тут — чекліст, решта як у меню кабінету. */
export function ServiceCardIcon({ name }: { name: string }) {
  if (name !== "tasks") return <CabinetNavIcon name={name} size={24} />;

  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M11 19.5H21M11 12.5H21M11 5.5H21" />
      <path d="M3 5.5L4 6.5L7 3.5M3 12.5L4 13.5L7 10.5M3 19.5L4 20.5L7 17.5" />
    </svg>
  );
}
