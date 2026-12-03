// Обкладинка дашборда (.ws-summary__cover): сайт без взаємодії.
import { StyleSheet, View } from "react-native";

import { SiteWeb, type SiteWebProps } from "@/components/website/site-web";
import { cabinet, radii } from "@/theme";

const COVER_RATIO = 361 / 333; // .ws-summary__cover на мобілці

export function SiteCover(props: SiteWebProps) {
  return (
    <View
      style={styles.cover}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="website-cover"
    >
      <SiteWeb {...props} cover />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { aspectRatio: COVER_RATIO, borderRadius: radii.lg, overflow: "hidden", backgroundColor: cabinet.photoBackground },
});
