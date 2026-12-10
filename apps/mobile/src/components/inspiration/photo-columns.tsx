// Фото у дві колонки (CSS column-count: 2): пропорції плиток — як у колажі дошки.
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { imageUrl } from "@/lib/image-url";
import { inspirationTileAspect } from "@/lib/inspiration-boards";
import { cabinet, radii, spacing } from "@/theme";
import { duration } from "@/theme/motion";
import { Pressable } from "@/ui/pressable";

import { splitColumns } from "./inspiration";

type PhotoColumnsProps = {
  images: string[];
  onPress: (index: number) => void;
  /** Довге натискання — дії з фото */
  onLongPress: (index: number) => void;
};

export function PhotoColumns({ images, onPress, onLongPress }: PhotoColumnsProps) {
  const shown = images.map((src, index) => ({ src, index }));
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
                accessibilityHint="Утримуйте, щоб поширити чи видалити"
                onPress={() => onPress(index)}
                onLongPress={() => onLongPress(index)}
              >
                <Image
                  source={{ uri: imageUrl(src) }}
                  style={[styles.photo, { aspectRatio: inspirationTileAspect(index) }]}
                  contentFit="cover"
                  transition={duration.fast}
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
