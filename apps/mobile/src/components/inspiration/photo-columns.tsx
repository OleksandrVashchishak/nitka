// Фото у дві колонки (CSS column-count: 2): пропорції плиток — як у колажі дошки.
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { imageUrl } from "@/lib/image-url";
import { inspirationTileAspect } from "@/lib/inspiration-boards";
import { cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";

import { splitColumns } from "./inspiration";

type PhotoColumnsProps = {
  images: string[];
  /** Не показувати (активне фото в переглядачі) */
  hidden?: number;
  onPress: (index: number) => void;
};

export function PhotoColumns({ images, hidden, onPress }: PhotoColumnsProps) {
  const shown = images.map((src, index) => ({ src, index })).filter((item) => item.index !== hidden);
  const columns = splitColumns(shown.map((item) => inspirationTileAspect(item.index)));
  return (
    <View style={styles.row}>
      {columns.map((column, side) => (
        <View key={side} style={styles.column}>
          {column.map((at) => {
            const { src, index } = shown[at];
            return (
              <Pressable feedback="scale"
                key={`${src}-${index}`}
                accessibilityRole="imagebutton"
                accessibilityLabel={`Відкрити зображення ${index + 1}`}
                testID={`photo-${index}`}
                onPress={() => onPress(index)}
              >
                <Image
                  source={{ uri: imageUrl(src) }}
                  style={[styles.photo, { aspectRatio: inspirationTileAspect(index) }]}
                  contentFit="cover"
                />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.ml,
  },
  column: {
    flex: 1,
    gap: spacing.ml,
  },
  photo: {
    width: "100%",
    borderRadius: radii.lg,
    backgroundColor: cabinet.photoBackground,
  },
});
