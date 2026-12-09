"use client";

import { Stepper } from "@/components/ui/stepper";

export type EditorTab = "design" | "content" | "settings";

type Props = {
  active: EditorTab;
  onChange: (tab: EditorTab) => void;
};

/** Кроки конструктора — спільний степер, як в апці (натискні). */
const ITEMS: Array<{ id: EditorTab; label: string }> = [
  { id: "design", label: "Дизайн" },
  { id: "content", label: "Наповнення" },
  { id: "settings", label: "Налаштування" },
];

export function WebsiteEditorNav({ active, onChange }: Props) {
  return (
    <nav className="we-nav" aria-label="Розділи редактора">
      <Stepper steps={ITEMS} active={active} onSelect={onChange} className="we-nav__steps" />
    </nav>
  );
}
