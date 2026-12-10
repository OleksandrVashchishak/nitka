// Одна дошка (InspirationBoardInner): шапка «назад / назва / + / меню» і фото у дві колонки.
// «+» одразу відкриває галерею чи камеру й вантажить у цю дошку; тап по фото — перегляд
// на весь екран; довге натискання — «Поширити» / «Видалити».
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BoardNameSheet } from "@/components/inspiration/board-name-sheet";
import { removeBoard, removeImage, renameBoard } from "@/components/inspiration/inspiration";
import { PhotoColumns } from "@/components/inspiration/photo-columns";
import { shareImage } from "@/components/inspiration/share-image";
import { useBoardUpload } from "@/components/inspiration/use-board-upload";
import { useChangeBoards, useInspirationBoards } from "@/components/inspiration/use-inspiration";
import { BackIcon } from "@/icons/cabinet-icons";
import { BoardFabIcon, PlusIcon, ShareNodesIcon } from "@/icons/inspiration-icons";
import { MoreIcon } from "@/icons/list-icons";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { ActionSheet } from "@/ui/action-sheet";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { PageLoader } from "@/ui/page-loader";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

const BACK_SIZE = 40;
const EMPTY_HEIGHT = 180;

type PhotoTarget = { index: number; src: string };

export function BoardScreen() {
  const { id, add } = useLocalSearchParams<{ id: string; add?: string }>();
  const query = useInspirationBoards();
  const change = useChangeBoards();
  const upload = useBoardUpload(id);

  const [menuOpen, setMenuOpen] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  // З порожньої картки на списку дошок («Завантажити фото») — одразу вибір джерела.
  const [sourceOpen, setSourceOpen] = useState(add === "1");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [photoMenu, setPhotoMenu] = useState<PhotoTarget | null>(null);
  const [photoDelete, setPhotoDelete] = useState<PhotoTarget | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const boards = query.data ?? [];
  const board = boards.find((item) => item.id === id);

  if (!board) return <PageLoader label="Завантажуємо дошку…" />;

  const openPhoto = (index: number) =>
    router.push({ pathname: "/inspiration-photo", params: { id: board.id, photo: String(index) } });

  async function refresh() {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  }

  async function share(src: string) {
    try {
      await shareImage(src);
    } catch {
      haptics.error();
      toast.error("Не вдалося поширити зображення");
    }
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
          disabled={upload.progress !== null}
          style={styles.fab}
          onPress={() => setSourceOpen(true)}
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
        {upload.progress ? (
          <View style={styles.progress} accessibilityLiveRegion="polite" testID="board-upload-progress">
            <ActivityIndicator size="small" color={brand.wine} />
            <Text variant="bodyMedium" color={cabinet.inspirationMuted}>
              {`Завантажуємо ${Math.min(upload.progress.done + 1, upload.progress.total)} з ${upload.progress.total}…`}
            </Text>
          </View>
        ) : null}

        {board.images.length ? (
          <PhotoColumns
            images={board.images}
            onPress={openPhoto}
            onLongPress={(index) => {
              haptics.selection();
              setPhotoMenu({ index, src: board.images[index] });
            }}
          />
        ) : upload.progress ? null : (
          <Pressable
            feedback="scale"
            accessibilityRole="button"
            testID="board-empty-add"
            style={styles.empty}
            onPress={() => setSourceOpen(true)}
          >
            <PlusIcon size={20} color={cabinet.inspirationMuted} />
            <Text variant="bodyMedium" color={cabinet.inspirationMuted}>
              Додати перші фото
            </Text>
          </Pressable>
        )}
      </ScrollView>

      <ActionSheet
        open={sourceOpen}
        onClose={() => setSourceOpen(false)}
        testID="add-images-source"
        items={[
          { key: "library", label: "Обрати з галереї", onPress: () => void upload.add("library") },
          { key: "camera", label: "Зробити фото", onPress: () => void upload.add("camera") },
        ]}
      />

      <ActionSheet
        open={photoMenu !== null}
        onClose={() => setPhotoMenu(null)}
        testID="photo-actions"
        items={[
          {
            key: "share",
            label: "Поширити",
            icon: <ShareNodesIcon />,
            onPress: () => {
              if (photoMenu) void share(photoMenu.src);
            },
          },
          {
            key: "delete",
            label: "Видалити",
            icon: <TrashIcon />,
            danger: true,
            onPress: () => setPhotoDelete(photoMenu),
          },
        ]}
      />

      <ConfirmSheet
        open={photoDelete !== null}
        title="Видалити зображення"
        description="Ви впевнені, що хочете видалити це зображення з дошки?"
        loading={change.isPending}
        onClose={() => setPhotoDelete(null)}
        onConfirm={() => {
          const target = photoDelete;
          if (!target) return;
          change.mutate(removeImage(board.id, target.index, target.src), {
            onSuccess: () => {
              haptics.warning();
              toast.success("Зображення прибрано з дошки");
              setPhotoDelete(null);
            },
          });
        }}
      />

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
              setNameOpen(false);
            },
          })
        }
      />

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
              toast.success(`Дошку «${board.title}» видалено`);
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
  progress: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  empty: {
    height: EMPTY_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    marginTop: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
  },
});
