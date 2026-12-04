import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { NameCardSheet, NameCardThumb } from "@/components/name-cards-design";
import { NAME_CARD_DEMO_NAMES, NAME_CARD_DESIGNS } from "@/lib/name-cards";
import { nameCardSheetHtml, nameCardThumbHtml } from "@/lib/name-cards-html";

// Стилі тут не потрібні (і vite не збирає scss у тестах).
vi.mock("@/styles/seating/name-cards.scss", () => ({}));

/** React 19 у SSR додає <link rel="preload"> для <img> — це не розмітка картки. */
function markup(node: ReactElement) {
  return renderToStaticMarkup(node).replace(/<link rel="preload"[^>]*\/>/g, "");
}

const dates = { short: "28.07.27", long: "28 липня 2027" };
const noDates = { short: "", long: "" };
const names = ["Марія Левченко", "Іван", "Анна-Марія О'Коннор <Ді>", "  Олег   Петренко Junior "];

describe("HTML іменних карток для апки збігається з JSX вебу", () => {
  for (const { id } of NAME_CARD_DESIGNS) {
    it(`лист: ${id}`, () => {
      for (const d of [dates, noDates]) {
        for (const forPrint of [false, true]) {
          expect(nameCardSheetHtml(names, id, d, { forPrint })).toBe(
            markup(<NameCardSheet names={names} designId={id} dates={d} forPrint={forPrint} />),
          );
        }
      }
      expect(nameCardSheetHtml(NAME_CARD_DEMO_NAMES, id, dates)).toBe(
        markup(<NameCardSheet names={NAME_CARD_DEMO_NAMES} designId={id} dates={dates} />),
      );
    });

    it(`мініатюра: ${id}`, () => {
      for (const name of [...names, ""]) {
        expect(nameCardThumbHtml(name, id, dates)).toBe(
          markup(<NameCardThumb name={name} designId={id} dates={dates} />),
        );
      }
    });
  }

  it("картинки беруться з assetBase", () => {
    expect(nameCardSheetHtml(["Марія"], "botanical", dates, { assetBase: "https://fata.studio" })).toContain(
      'src="https://fata.studio/name-cards/olive-branch.png"',
    );
  });
});
