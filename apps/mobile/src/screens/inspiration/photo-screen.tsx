// Перегляд фото на весь екран, як у «Фото» на айфоні: чорний фон, свайп між фото,
// щипок і подвійний тап — зум, свайп вниз — закрити, тап — сховати / показати кнопки.
// Поверх: «Закрити», лічильник, «Поширити» і «Видалити».
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { FlatList, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { removeImage } from "@/components/inspiration/inspiration";
import { shareImage } from "@/components/inspiration/share-image";
import { useChangeBoards, useInspirationBoards } from "@/components/inspiration/use-inspiration";
import { ZoomablePhoto } from "@/components/inspiration/zoomable-photo";
import { ShareNodesIcon } from "@/icons/inspiration-icons";
import { CloseIcon } from "@/icons/list-icons";
import { TrashIcon } from "@/icons/row-icons";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { cabinet, radii, spacing } from "@/theme";
import { enterFade, exitFade } from "@/theme/motion";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { PageLoader } from "@/ui/page-loader";
import { SheetOverlayProvider } from "@/ui/sheet";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";
import { useContentWidth } from "@/ui/content-column";

const CONTROL = 44;

// Екран — прозора модалка (окремий нативний шар), тож шторка підтвердження інакше
// відкрилась би під ним і «Видалити» здавалось би мертвим.
export function PhotoScreen() {
  return (
    <SheetOverlayProvider>
      <PhotoViewer />
    </SheetOverlayProvider>
  );
}

function PhotoViewer() {
  const { id, photo } = useLocalSearchParams<{ id: string; photo: string }>();
  const query = useInspirationBoards();
  const change = useChangeBoards();
  const window = useWindowDimensions();
  const page = { width: useContentWidth(), height: window.height };
  const insets = useSafeAreaInsets();
  const dismissProgress = useSharedValue(0);

  const [index, setIndex] = useState(() => Number.parseInt(photo ?? "0", 10) || 0);
  const [chrome, setChrome] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [sharing, setSharing] = useState(false);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: 1 - dismissProgress.get() }));

  const board = query.data?.find((item) => item.id === id);
  const count = board?.images.length ?? 0;

  if (!board || !count) return <PageLoader label="Завантажуємо фото…" />;

  const current = Math.min(Math.max(index, 0), count - 1);
  const src = board.images[current];

  function onScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / page.width));
  }

  async function share() {
    if (sharing) return;
    setSharing(true);
    try {
      await shareImage(src);
    } catch {
      haptics.error();
      toast.error("Не вдалося поширити зображення");
    } finally {
      setSharing(false);
    }
  }

  function confirmDelete() {
    void change.mutateAsync(removeImage(id, current, src)).then(
      () => {
        haptics.warning();
        toast.success("Зображення прибрано з дошки");
        setDeleteOpen(false);
        // Після видалення список зсувається: на цьому місці вже наступне фото.
        if (count === 1) router.back();
        else setIndex(Math.min(current, count - 2));
      },
      () => undefined,
    );
  }

  return (
    <View style={styles.root} testID="screen-inspiration-photo">
      <StatusBar style="light" hidden={!chrome} animated />
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]} />

      <FlatList
        data={board.images}
        keyExtractor={(image, i) => `${image}-${i}`}
        horizontal
        pagingEnabled
        scrollEnabled={!zoomed}
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={current}
        getItemLayout={(_, i) => ({ length: page.width, offset: page.width * i, index: i })}
        windowSize={3}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        onMomentumScrollEnd={onScrollEnd}
        renderItem={({ item }) => (
          <ZoomablePhoto
            src={item}
            page={page}
            dismissProgress={dismissProgress}
            onZoomChange={setZoomed}
            onTap={() => setChrome((shown) => !shown)}
            onDismiss={() => router.back()}
          />
        )}
      />

      {chrome ? (
        <>
          <Animated.View
            entering={enterFade()}
            exiting={exitFade()}
            pointerEvents="box-none"
            style={[styles.bar, styles.top, { paddingTop: insets.top + spacing.md }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Закрити"
              testID="photo-close"
              hitSlop={spacing.md}
              style={styles.control}
              onPress={() => router.back()}
            >
              <CloseIcon size={16} color={cabinet.viewerText} />
            </Pressable>
            {count > 1 ? (
              <Text variant="bodyStrong" color={cabinet.viewerText} testID="photo-counter" style={styles.counter}>
                {`${current + 1} з ${count}`}
              </Text>
            ) : null}
            <View style={styles.spacer} />
          </Animated.View>

          <Animated.View
            entering={enterFade()}
            exiting={exitFade()}
            pointerEvents="box-none"
            style={[styles.bar, styles.bottom, { paddingBottom: insets.bottom + spacing.md }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Поширити"
              testID="photo-share"
              disabled={sharing}
              hitSlop={spacing.md}
              style={styles.control}
              onPress={() => void share()}
            >
              <ShareNodesIcon color={cabinet.viewerText} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Видалити"
              testID="photo-delete"
              hitSlop={spacing.md}
              style={styles.control}
              onPress={() => setDeleteOpen(true)}
            >
              <TrashIcon color={cabinet.viewerText} />
            </Pressable>
          </Animated.View>
        </>
      ) : null}

      <ConfirmSheet
        open={deleteOpen}
        title="Видалити зображення"
        description="Ви впевнені, що хочете видалити це зображення з дошки?"
        loading={change.isPending}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    backgroundColor: cabinet.viewerBackground,
  },
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
  },
  top: {
    top: 0,
  },
  bottom: {
    bottom: 0,
  },
  counter: {
    fontVariant: ["tabular-nums"],
  },
  control: {
    width: CONTROL,
    height: CONTROL,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: cabinet.viewerControl,
  },
  spacer: {
    width: CONTROL,
  },
});
