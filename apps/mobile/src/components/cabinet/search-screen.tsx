// Мобільний пошук (CabinetSearchScreen + CabinetSearchEmpty з cabinet-search.tsx):
// повноекранний шар з полем зверху; шукає по всьому списку, без фільтрів.
import type { ReactNode } from "react";
import { Modal, TextInput as RNTextInput, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CloseIcon, SearchIcon } from "@/icons/list-icons";
import { cabinet, fontScale, radii, spacing, typography } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";
import { SheetOverlayProvider } from "@/ui/sheet";

const FIELD_HEIGHT = 44;
const FIELD_ICON_SLOT = 40;
const CLOSE_SIZE = 36;
const HIT_SLOP = 8;

type SearchScreenProps = {
  open: boolean;
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
  placeholder: string;
  children?: ReactNode;
  /** Шторки екрана (меню, форма): RN Modal перекриває кореневий шар шторок, тож поки пошук відкритий, вони живуть тут і малюються над ним. */
  sheets?: ReactNode;
};

export function SearchScreen({ open, value, onChange, onClose, placeholder, children, sheets }: SearchScreenProps) {
  return (
    <Modal visible={open} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <SafeAreaView style={styles.root} edges={["top", "bottom"]} testID="search-screen">
        <View style={styles.bar}>
          <View style={styles.field}>
            <View style={styles.fieldIcon}>
              <SearchIcon />
            </View>
            <RNTextInput
              maxFontSizeMultiplier={fontScale.input}
              autoFocus
              value={value}
              onChangeText={onChange}
              placeholder={placeholder}
              placeholderTextColor={cabinet.searchPlaceholder}
              accessibilityLabel={placeholder}
              returnKeyType="search"
              autoCorrect={false}
              testID="search-input"
              style={styles.input}
            />
            {value ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Очистити пошук"
                hitSlop={HIT_SLOP}
                style={styles.clear}
                onPress={() => onChange("")}
              >
                <CloseIcon size={14} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Закрити пошук"
            testID="search-close"
            style={styles.close}
            onPress={onClose}
          >
            <CloseIcon />
          </Pressable>
        </View>
        <View style={styles.body}>{children}</View>
      </SafeAreaView>
        <SheetOverlayProvider>{sheets}</SheetOverlayProvider>
    </Modal>
  );
}

export function SearchEmpty({ query, itemsLabel }: { query: string; itemsLabel: string }) {
  return (
    <View style={styles.empty} testID="search-empty">
      <Text variant="emptyTitle">Нічого не знайдено</Text>
      <Text variant="small" color={cabinet.textSubtle} style={styles.center}>
        {`За запитом «${query.trim()}» немає ${itemsLabel}.\nПеревірте написання.`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: cabinet.searchScreen,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
    paddingVertical: spacing.xl,
    paddingRight: spacing.xl,
    paddingLeft: spacing.x3,
    backgroundColor: cabinet.surface,
  },
  field: {
    flex: 1,
    height: FIELD_HEIGHT,
    justifyContent: "center",
    borderRadius: radii.xl,
    backgroundColor: cabinet.fieldFill, // як поля форм (ui/field-style)
  },
  fieldIcon: {
    position: "absolute",
    left: spacing.lg,
  },
  input: {
    height: "100%",
    paddingHorizontal: FIELD_ICON_SLOT,
    paddingVertical: 0,
    ...typography.input,
    lineHeight: undefined,
    color: cabinet.text,
  },
  clear: {
    position: "absolute",
    right: spacing.lg,
  },
  close: {
    width: CLOSE_SIZE,
    height: CLOSE_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    paddingHorizontal: spacing.xl,
  },
  empty: {
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.x3,
    paddingVertical: spacing.x6,
    paddingHorizontal: spacing.x3,
    borderWidth: 1,
    borderColor: cabinet.emptyBorder,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
  },
  center: {
    textAlign: "center",
  },
});
