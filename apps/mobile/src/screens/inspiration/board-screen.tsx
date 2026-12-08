// Одна дошка (InspirationBoardInner): шапка «назад / назва / + / меню» і фото у дві колонки.
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AddImagesSheet } from "@/components/inspiration/add-images-sheet";
import { BoardNameSheet } from "@/components/inspiration/board-name-sheet";
import { addedImagesText, addImages, removeBoard, renameBoard } from "@/components/inspiration/inspiration";
import { PhotoColumns } from "@/components/inspiration/photo-columns";
import { useChangeBoards, useInspirationBoards } from "@/components/inspiration/use-inspiration";
import { BackIcon } from "@/icons/cabinet-icons";
import { BoardFabIcon } from "@/icons/inspiration-icons";
import { MoreIcon } from "@/icons/list-icons";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { brand, cabinet, spacing } from "@/theme";
import { ActionSheet } from "@/ui/action-sheet";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { PageLoader } from "@/ui/page-loader";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const BACK_SIZE = 40;

export function BoardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useInspirationBoards();
  const change = useChangeBoards();

  const [menuOpen, setMenuOpen] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [addBoardId, setAddBoardId] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const boards = query.data ?? [];
  const board = boards.find((item) => item.id === id);

  if (!board) return <PageLoader label="Завантажуємо дошку…" />;

  async function saveImages(boardId: string, urls: string[]) {
    await change.mutateAsync(addImages(boardId, urls));
    haptics.success();
    toast.success("Додано", addedImagesText(urls.length));
    setAddBoardId(null);
    if (boardId !== id) router.setParams({ id: boardId });
  }

  async function refresh() {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-inspiration-board">
      <ScreenGlow />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Назад"
          testID="header-back"
          style={styles.back}
          onPress={() => router.back()}
        >
          <BackIcon />
        </Pressable>
        <View style={styles.flex}>
          <Text variant="subheading" accessibilityRole="header" numberOfLines={1}>
            {board.title}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Додати зображення"
          testID="board-add-image"
          hitSlop={spacing.xs}
          style={styles.fab}
          onPress={() => setAddBoardId(board.id)}
        >
          <BoardFabIcon />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Меню дошки «${board.title}»`}
          testID="board-menu"
          hitSlop={spacing.lg}
          onPress={() => setMenuOpen(true)}
        >
          <MoreIcon />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={brand.wine}
            colors={[brand.wine]}
          />
        }
      >
        {board.images.length ? (
          <PhotoColumns
            images={board.images}
            onPress={(index) =>
              router.push({ pathname: "/inspiration-photo", params: { id: board.id, photo: String(index) } })
            }
          />
        ) : (
          <Text color={cabinet.inspirationMuted} style={styles.empty}>
            Поки немає зображень — додай перше.
          </Text>
        )}
      </ScrollView>

      <BoardNameSheet
        open={nameOpen}
        mode="rename"
        initialTitle={board.title}
        saving={change.isPending}
        onClose={() => setNameOpen(false)}
        onSave={(title) =>
          change.mutate(renameBoard(board.id, title), {
            onSuccess: () => {
              haptics.success();
              toast.success("Перейменовано", `Тепер це «${title}»`);
              setNameOpen(false);
            },
          })
        }
      />

      <AddImagesSheet boardId={addBoardId} boards={boards} onClose={() => setAddBoardId(null)} onSave={saveImages} />

      <ActionSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={board.title}
        testID="board-actions"
        items={[
          { key: "rename", label: "Перейменувати", icon: <EditIcon />, onPress: () => setNameOpen(true) },
          { key: "delete", label: "Видалити", icon: <TrashIcon />, danger: true, onPress: () => setDeleteOpen(true) },
        ]}
      />

      <ConfirmSheet
        open={deleteOpen}
        title="Видалити дошку"
        description={`Ви впевнені, що хочете видалити «${board.title}»?`}
        loading={change.isPending}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() =>
          // Спочатку назад: після видалення цьому екрану нема чого показувати.
          // mutateAsync — колбеки mutate не спрацювали б після виходу з екрана.
          void change.mutateAsync(removeBoard(board.id)).then(
            () => {
              haptics.warning();
              toast.success("Видалено", `«${board.title}» прибрано`);
              router.back();
            },
            () => undefined,
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.xl,
  },
  back: {
    width: BACK_SIZE,
    height: BACK_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  flex: {
    flex: 1,
  },
  fab: {
    marginRight: spacing.lg,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x6,
  },
  empty: {
    marginTop: spacing.x6,
  },
});
