// Картка дошки в сітці: колаж із 4 фото (пропорції мобільного вебу) або «Завантажити фото».
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { MoreIcon } from "@/icons/list-icons";
import { imageUrl } from "@/lib/image-url";
import { imageCountLabel, type InspirationBoard } from "@/lib/inspiration-boards";
import { cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

// .cabinet-inspiration-tile (≤767px): ліва колонка — фото 0 і 2, права — 1 і 3.
const COLUMNS = [
  [
    { index: 0, aspect: 81.8422 / 80.6022 },
    { index: 2, aspect: 81.8422 / 85.4377 },
  ],
  [
    { index: 1, aspect: 81.8422 / 105.403 },
    { index: 3, aspect: 81.9669 / 60.637 },
  ],
];
const EMPTY_ASPECT = 168.77 / 171;
const TILE_GAP = 5;
const TILE_RADIUS = 2.5;

type BoardCardProps = {
  board: InspirationBoard;
  onOpen: () => void;
  onUpload: () => void;
  onMenu: () => void;
};

export function BoardCard({ board, onOpen, onUpload, onMenu }: BoardCardProps) {
  const empty = board.images.length === 0;
  return (
    <View style={styles.card}>
      {empty ? (
        <Pressable feedback="scale" accessibilityRole="button" testID={`board-upload-${board.id}`} style={styles.upload} onPress={onUpload}>
          <Text variant="captionMedium" color={cabinet.inspirationPlaceholder}>
            Завантажити фото
          </Text>
        </Pressable>
      ) : (
        <Pressable feedback="scale" accessibilityRole="button" accessibilityLabel={board.title} onPress={onOpen} style={styles.collage}>
          {COLUMNS.map((column) => (
            <View key={column[0].index} style={styles.column}>
              {column.map(({ index, aspect }) => {
                const src = board.images[index];
                const style = [styles.tile, { aspectRatio: aspect }];
                return src ? (
                  <Image key={index} source={{ uri: imageUrl(src) }} style={style} contentFit="cover" />
                ) : (
                  <View key={index} style={style} />
                );
              })}
            </View>
          ))}
        </Pressable>
      )}
      <View style={styles.meta}>
        <Pressable accessibilityRole="button" testID={`board-open-${board.id}`} style={styles.flex} onPress={onOpen}>
          {/* довга назва («Флористика») зменшується, а не рветься посеред слова */}
          <Text variant="subheading" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {board.title}
          </Text>
          {empty ? null : (
            <Text variant="bodyTight" color={cabinet.inspirationMuted}>
              {imageCountLabel(board.images.length)}
            </Text>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Меню дошки «${board.title}»`}
          testID={`board-menu-${board.id}`}
          hitSlop={spacing.md}
          onPress={onMenu}
        >
          <MoreIcon />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.ml,
  },
  upload: {
    aspectRatio: EMPTY_ASPECT,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    borderRadius: radii.sm,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.cardShadow,
  },
  collage: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: TILE_GAP,
  },
  column: {
    flex: 1,
    gap: TILE_GAP,
  },
  tile: {
    width: "100%",
    borderRadius: TILE_RADIUS,
    backgroundColor: cabinet.photoBackground,
  },
  meta: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  flex: {
    flex: 1,
    gap: spacing.xs,
  },
});
