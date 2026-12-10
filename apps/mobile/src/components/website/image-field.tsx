// Фото в редакторі (website-image-field.tsx): вибір з галереї, стискання, завантаження.
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { PencilLineIcon } from "@/icons/website-icons";
import { TrashIcon } from "@/icons/row-icons";
import { haptics } from "@/lib/haptics";
import { imageUrl } from "@/lib/image-url";
import { toast } from "@/lib/toast";
import { uploadImage } from "@/lib/upload-image";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";

type Props = { label: string; value: string; onChange: (url: string) => void; hint?: string; testID?: string };

export function ImageField({ label, value, onChange, hint, testID }: Props) {
  const [uploading, setUploading] = useState(false);

  async function pick() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
      if (result.canceled) return;
      setUploading(true);
      const { url } = await uploadImage(result.assets[0]);
      onChange(url);
      haptics.success();
    } catch (err) {
      haptics.error();
      toast.error("Не вдалось завантажити", err instanceof Error ? err.message : undefined);
    } finally {
      setUploading(false);
    }
  }

  return (
    <View style={styles.root}>
      <Text variant="label">{label}</Text>
      {/* Дії — на самому фото: натиск на фото чи «Змінити» відкриває галерею, кошик прибирає. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}: змінити фото` : `${label}: додати фото`}
        disabled={uploading}
        testID={testID}
        style={[styles.photo, !value && styles.empty]}
        onPress={() => void pick()}
      >
        {value ? (
          <>
            <Image source={imageUrl(value)} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
            <View style={styles.overlayActions}>
              <View style={styles.chip} pointerEvents="none">
                <PencilLineIcon />
                <Text variant="buttonS">Змінити</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${label}: прибрати фото`}
                disabled={uploading}
                hitSlop={spacing.sm}
                style={styles.round}
                onPress={() => onChange("")}
              >
                <TrashIcon size={16} color={brand.blaze} />
              </Pressable>
            </View>
          </>
        ) : (
          <Text variant="buttonS">+ Додати фото</Text>
        )}
        {uploading ? (
          <View style={styles.busy}>
            <ActivityIndicator color={cabinet.surface} />
            <Text variant="caption" color={cabinet.surface}>
              Стискаємо й завантажуємо…
            </Text>
          </View>
        ) : null}
      </Pressable>
      {hint ? (
        <Text variant="caption" color={cabinet.textSubtle}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const CONTROL = 32;

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  photo: {
    height: 140,
    borderRadius: radii.lg,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cabinet.photoBackground,
  },
  empty: { backgroundColor: cabinet.fieldFill },
  overlayActions: { position: "absolute", right: spacing.md, bottom: spacing.md, flexDirection: "row", gap: spacing.sm },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    height: CONTROL,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: cabinet.surface,
  },
  round: {
    width: CONTROL,
    height: CONTROL,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: CONTROL / 2,
    backgroundColor: cabinet.surface,
  },
  busy: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: cabinet.overlay,
  },
});
