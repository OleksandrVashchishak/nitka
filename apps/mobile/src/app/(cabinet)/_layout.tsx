import { Stack } from "expo-router";

import { MORE_LINKS } from "@/components/cabinet/cabinet-nav";
import { markTransitionDone } from "@/hooks/use-transition-done";
import { cabinet } from "@/theme";

// Таби — корінь; розділи з «Ще» відкриваються поверх них у native stack
// (свайп назад на iOS, системна «Назад» на Android), без нижнього меню — як у вебі.
// Expo Router 58 показує лише оголошені екрани.
export default function CabinetLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cabinet.background } }}
      // Екран доїхав — важкий вміст на ньому можна монтувати (useTransitionDone).
      screenListeners={{
        transitionEnd: (event) => {
          if (!event.data.closing && event.target) markTransitionDone(event.target);
        },
      }}
    >
      <Stack.Screen name="(tabs)" />
      {MORE_LINKS.map((item) => (
        <Stack.Screen key={item.label} name={String(item.href).slice(1)} />
      ))}
      {/* Розумне планування (2.3): у вебі — оверлей над Завданнями, тут — екран стека */}
      <Stack.Screen name="smart-planning" />
      {/* Сповіщення (2.7): тап по дзвіночку Огляду */}
      <Stack.Screen name="notifications" />
      {/* Дошка натхнення (2.14): одна дошка й перегляд фото на весь екран — прозора
          модалка, щоб при свайпі вниз крізь чорний фон проступала дошка */}
      <Stack.Screen name="inspiration-board" />
      <Stack.Screen
        name="inspiration-photo"
        options={{
          presentation: "transparentModal",
          animation: "fade",
          gestureEnabled: false,
          contentStyle: { backgroundColor: "transparent" },
        }}
      />
      <Stack.Screen name="website-edit" />
      {/* Візард розсадки (2.15a): у вебі — оверлей над «Розсадкою», тут — екран стека */}
      <Stack.Screen name="seating-wizard" />
      {/* «Редагувати групи» (2.15d): у вебі — модалка на весь екран */}
      <Stack.Screen name="seating-groups" />
      {/* «Дизайн іменних карток» (2.15e): у вебі — оверлей на весь екран */}
      <Stack.Screen name="seating-name-cards" />
    </Stack>
  );
}
