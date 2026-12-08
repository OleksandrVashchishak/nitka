// «Дошка натхнення» — крок 2.14. Еталон: couple-inspiration-page.tsx на мобілці (≤767px):
// сітка дошок по дві, закріплена «Додати дошку», меню дошки. Понад веб: pull-to-refresh.
import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/cabinet/empty-state";
import { BackTitle } from "@/components/cabinet/page-header";
import { AddImagesSheet } from "@/components/inspiration/add-images-sheet";
import { BoardCard } from "@/components/inspiration/board-card";
import { BoardNameSheet } from "@/components/inspiration/board-name-sheet";
import { addBoard, addedImagesText, addImages, removeBoard, renameBoard } from "@/components/inspiration/inspiration";
import { useChangeBoards, useInspirationBoards } from "@/components/inspiration/use-inspiration";
import { PlusIcon } from "@/icons/inspiration-icons";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import { haptics } from "@/lib/haptics";
import { newInspirationBoardId, type InspirationBoard } from "@/lib/inspiration-boards";
import { toast } from "@/lib/toast";
import { brand, cabinet, spacing } from "@/theme";
import { duration, enterDown, stagger } from "@/theme/motion";
import { ActionSheet } from "@/ui/action-sheet";
import { Button } from "@/ui/button";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { PageLoader } from "@/ui/page-loader";
import { ScreenGlow } from "@/ui/screen-glow";

export function InspirationScreen() {
  const query = useInspirationBoards();
  const reduceMotion = useReducedMotion();
  const change = useChangeBoards();

  const [nameOpen, setNameOpen] = useState(false);
  const [renaming, setRenaming] = useState<InspirationBoard | null>(null);
  const [addBoardId, setAddBoardId] = useState<string | null>(null);
  const [menuTarget, setMenuTarget] = useState<InspirationBoard | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InspirationBoard | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  if (query.isPending) return <PageLoader label="Завантажуємо дошки…" />;

  const boards = query.data ?? [];
  const openBoard = (id: string) => router.push({ pathname: "/inspiration-board", params: { id } });

  function saveName(title: string) {
    const target = renaming;
    change.mutate(target ? renameBoard(target.id, title) : addBoard(newInspirationBoardId(), title), {
      onSuccess: () => {
        haptics.success();
        if (target) toast.success("Перейменовано", `Тепер це «${title}»`);
        else toast.success("Додано", `Дошку «${title}» створено`);
        setNameOpen(false);
      },
    });
  }

  async function saveImages(boardId: string, urls: string[]) {
    await change.mutateAsync(addImages(boardId, urls));
    haptics.success();
    toast.success("Додано", addedImagesText(urls.length));
    setAddBoardId(null);
    openBoard(boardId);
  }

  async function refresh() {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safe} testID="screen-inspiration">
      <ScreenGlow />
      <View style={styles.header}>
        <BackTitle title="Дошка натхнення" />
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
        {!query.data ? (
          <EmptyState
            title="Проблеми на сервері"
            description={query.error?.message}
            actions={
              <Button tone="ink" size="m" testID="inspiration-retry" onPress={() => void query.refetch()}>
                Спробувати ще
              </Button>
            }
          />
        ) : (
          <View style={styles.grid}>
            {boards.map((board, index) => (
              <Animated.View
                key={board.id}
                entering={enterDown(reduceMotion, duration.base, Math.min(index, stagger.max) * stagger.step)}
                style={styles.cell}
              >
                <BoardCard
                  board={board}
                  onOpen={() => openBoard(board.id)}
                  onUpload={() => setAddBoardId(board.id)}
                  onMenu={() => setMenuTarget(board)}
                />
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>

      {query.data ? (
        <View style={styles.bar}>
          <Button
            tone="ghost"
            size="l"
            fullWidth
            icon={<PlusIcon />}
            testID="board-add"
            onPress={() => {
              setRenaming(null);
              setNameOpen(true);
            }}
          >
            Додати дошку
          </Button>
        </View>
      ) : null}

      <BoardNameSheet
        open={nameOpen}
        mode={renaming ? "rename" : "create"}
        initialTitle={renaming?.title ?? ""}
        saving={change.isPending}
        onClose={() => setNameOpen(false)}
        onSave={saveName}
      />

      <AddImagesSheet boardId={addBoardId} boards={boards} onClose={() => setAddBoardId(null)} onSave={saveImages} />

      <ActionSheet
        open={menuTarget !== null}
        onClose={() => setMenuTarget(null)}
        title={menuTarget?.title}
        testID="board-actions"
        items={[
          {
            key: "rename",
            label: "Перейменувати",
            icon: <EditIcon />,
            onPress: () => {
              setRenaming(menuTarget);
              setNameOpen(true);
            },
          },
          {
            key: "delete",
            label: "Видалити",
            icon: <TrashIcon />,
            danger: true,
            onPress: () => setDeleteTarget(menuTarget),
          },
        ]}
      />

      <ConfirmSheet
        open={deleteTarget !== null}
        title="Видалити дошку"
        description={
          deleteTarget
            ? `Ви впевнені, що хочете видалити «${deleteTarget.title}»?`
            : "Ви впевнені, що хочете видалити цю дошку?"
        }
        loading={change.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          const target = deleteTarget;
          if (!target) return;
          change.mutate(removeBoard(target.id), {
            onSuccess: () => {
              haptics.warning();
              toast.success("Видалено", `«${target.title}» прибрано`);
              setDeleteTarget(null);
            },
          });
        }}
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.x3,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.x3,
  },
  cell: {
    width: "47.5%",
  },
  bar: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
});
