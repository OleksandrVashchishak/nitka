// Фото в редакторі (website-image-field.tsx): вибір з галереї, стискання, завантаження.
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { imageUrl } from "@/lib/image-url";
import { toast } from "@/lib/toast";
import { uploadImage } from "@/lib/upload-image";
import { cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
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
      <Text color={cabinet.textMuted}>{label}</Text>
      {value ? <Image source={imageUrl(value)} style={styles.photo} contentFit="cover" accessible={false} /> : null}
      <View style={styles.actions}>
        <Button
          tone="ghost"
          size="s"
          fullWidth
          loading={uploading}
          loadingText="Стискаємо й завантажуємо…"
          testID={testID}
          onPress={() => void pick()}
        >
          {value ? "Змінити фото" : "Додати фото"}
        </Button>
        {value ? (
          <Button tone="ghost" size="s" fullWidth disabled={uploading} onPress={() => onChange("")}>
            Прибрати
          </Button>
        ) : null}
      </View>
      {hint ? (
        <Text variant="caption" color={cabinet.textSubtle}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  photo: { height: 140, borderRadius: radii.lg, backgroundColor: cabinet.photoBackground },
  actions: { gap: spacing.md },
});
