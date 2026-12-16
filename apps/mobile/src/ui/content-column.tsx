// Колонка вмісту: на телефоні — увесь екран, на планшеті й у горизонталі —
// layout.maxContentWidth по центру (QA-BUGS №34). Шторки й тости рендеряться
// всередині колонки, тож теж не ширші за неї.
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { layout } from "@/theme";

/** Ширина колонки вмісту — замість useWindowDimensions().width для розмітки. */
export function useContentWidth() {
  const { width } = useWindowDimensions();
  return Math.min(width, layout.maxContentWidth);
}

export function ContentColumn({ children }: { children: ReactNode }) {
  return <View style={styles.column}>{children}</View>;
}

const styles = StyleSheet.create({
  column: {
    flex: 1,
    width: "100%",
    maxWidth: layout.maxContentWidth,
    alignSelf: "center",
  },
});
