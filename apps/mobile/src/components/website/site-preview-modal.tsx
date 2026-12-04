// «Перегляд сайту» (.we-editor__preview-wrap--open): повноекранний передогляд.
import { Modal, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { SiteWeb, type SiteWebProps } from "@/components/website/site-web";
import { CloseIcon } from "@/icons/list-icons";
import { cabinet, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

type Props = SiteWebProps & { open: boolean; onClose: () => void };

export function SitePreviewModal({ open, onClose, ...site }: Props) {
  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.safe}>
          <View style={styles.head}>
            <Text variant="heading" accessibilityRole="header" style={styles.title}>
              Передогляд сайту
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Закрити передогляд"
              testID="website-preview-close"
              hitSlop={spacing.xl}
              onPress={onClose}
            >
              <CloseIcon size={24} />
            </Pressable>
          </View>
          {open ? <SiteWeb {...site} /> : null}
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: cabinet.surface },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.xl, padding: spacing.xl },
  title: { flex: 1 },
});
