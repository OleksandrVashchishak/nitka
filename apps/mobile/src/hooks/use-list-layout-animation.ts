// Список «дихає»: коли рядок додали, видалили, виконали чи список пересортували, сусідні
// рядки плавно з'їжджають на нові місця, новий проявляється, видалений тане — замість
// стрибка. FlashList перевикористовує комірки, тож Reanimated-переходи на рядках
// ненадійні; FlashList радить системний LayoutAnimation + prepareForLayoutAnimationRender.
// Перша поява списку (з порожнього) і повне спорожнення не анімуються. З Reduce Motion — без руху.
import { useState } from "react";
import { LayoutAnimation, type LayoutAnimationConfig } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { duration } from "@/theme/motion";

type PreparableList = { prepareForLayoutAnimationRender: () => void };

const LIST_LAYOUT: LayoutAnimationConfig = {
  duration: duration.slow,
  create: { type: "easeInEaseOut", property: "opacity" },
  // Пружина без відскоку, як spring.settle: рядки доїжджають, а не різко зупиняються.
  update: { type: "spring", springDamping: 1 },
  delete: { type: "easeInEaseOut", property: "opacity", duration: duration.exit },
};

/** `keys` — ключі рядків у порядку показу (ті самі, що keyExtractor). */
export function useListLayoutAnimation(keys: readonly string[], listRef: { current: PreparableList | null }) {
  const reduceMotion = useReducedMotion();
  const signature = keys.join("|");
  const [previous, setPrevious] = useState(signature);

  // Зміна виявляється під час рендеру: LayoutAnimation треба налаштувати ДО коміту з новими
  // рядками (в ефекті вже пізно — анімувався б наступний коміт). Тому тут свідомо торкаємось
  // ref під час рендеру: лише викликаємо метод списку, на сам рендер це не впливає.
  if (previous !== signature) {
    setPrevious(signature);
    if (previous !== "" && signature !== "" && !reduceMotion) {
      // eslint-disable-next-line react-hooks/refs
      listRef.current?.prepareForLayoutAnimationRender();
      LayoutAnimation.configureNext(LIST_LAYOUT);
    }
  }
}
