// Підкреслене синє посилання карток Огляду (.cabinet-stat-link, -guests-link, -day-plan-link,
// .cabinet-panel-link: 14/600, --cab-link). Перехід за `href` або власна дія `onPress`.
import { router, type Href } from "expo-router";
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { cabinet, spacing } from "@/theme";
import { Text } from "@/ui/text";

const PRESSED_OPACITY = 0.7;

type CardLinkProps = {
  children: string;
  href?: Href;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function CardLink({ children, href, onPress, style, testID }: CardLinkProps) {
  return (
    <Pressable
      accessibilityRole="link"
      hitSlop={spacing.md}
      testID={testID}
      onPress={() => {
        if (onPress) onPress();
        else if (href) router.navigate(href);
      }}
      style={style}
    >
      {({ pressed }) => (
        <Text variant="link" color={cabinet.link} style={[styles.text, pressed && styles.pressed]}>
          {children}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  text: {
    textDecorationLine: "underline",
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
