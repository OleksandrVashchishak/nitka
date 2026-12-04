// Перегляд фото (cabinet-inspiration-viewer-page на ≤767px): «Назад», велике фото зі
// свайпом, стрілками й лічильником, «Поширити» / «Видалити», решта фото у дві колонки.
// Свайп — нативна посторінкова прокрутка (без переходу по колу, на відміну від стрілок).
import { File, Paths } from "expo-file-system";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import { useRef, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { removeImage } from "@/components/inspiration/inspiration";
import { PhotoColumns } from "@/components/inspiration/photo-columns";
import { useChangeBoards, useInspirationBoards } from "@/components/inspiration/use-inspiration";
import { BackIcon } from "@/icons/cabinet-icons";
import { ShareNodesIcon, SlideChevronIcon } from "@/icons/inspiration-icons";
import { TrashIcon } from "@/icons/row-icons";
import { haptics } from "@/lib/haptics";
import { imageUrl } from "@/lib/image-url";
import { toast } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { PageLoader } from "@/ui/page-loader";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const HERO_ASPECT = 355 / 262;
const NAV_SIZE = 32;

async function shareImage(src: string) {
  const url = imageUrl(src);
  const extension = /\.(png|webp|gif)(\?|$)/i.exec(url)?.[1]?.toLowerCase() ?? "jpg";
  const file = await File.downloadFileAsync(url, new File(Paths.cache, `fata-inspiration.${extension}`), {
    idempotent: true,
  });
  await Sharing.shareAsync(file.uri, { mimeType: `image/${extension === "jpg" ? "jpeg" : extension}` });
}

export function PhotoScreen() {
  const { id, photo } = useLocalSearchParams<{ id: string; photo: string }>();
  const query = useInspirationBoards();
  const change = useChangeBoards();
  const width = useWindowDimensions().width - spacing.xl * 2;
  const pager = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(() => Number.parseInt(photo ?? "0", 10) || 0);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [sharing, setSharing] = useState(false);

  const board = query.data?.find((item) => item.id === id);
  const count = board?.images.length ?? 0;

  if (!board || !count) return <PageLoader label="Завантажуємо дошку…" />;

  const current = Math.min(Math.max(index, 0), count - 1);
  const src = board.images[current];
  const height = width / HERO_ASPECT;

  function show(next: number, animated: boolean) {
    setIndex(next);
    pager.current?.scrollTo({ x: next * width, animated });
  }

  function onScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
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
        toast.success("Видалено", "Зображення прибрано з дошки");
        setDeleteOpen(false);
        if (count === 1) router.back();
        else show(Math.min(current, count - 2), false);
      },
      () => undefined,
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-inspiration-photo">
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" testID="header-back" style={styles.back} onPress={() => router.back()}>
          <BackIcon />
          <Text variant="bodyStrong" color={cabinet.inspirationAction}>
            Назад
          </Text>
        </Pressable>

        <View style={[styles.stage, { height }]}>
          <ScrollView
            ref={pager}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: current * width, y: 0 }}
            onMomentumScrollEnd={onScrollEnd}
          >
            {board.images.map((image, i) => (
              <Image key={`${image}-${i}`} source={{ uri: imageUrl(image) }} style={{ width, height }} contentFit="contain" />
            ))}
          </ScrollView>
          {count > 1 ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Попереднє зображення"
                testID="photo-prev"
                hitSlop={spacing.md}
                style={[styles.nav, styles.prev, { top: (height - NAV_SIZE) / 2 }]}
                onPress={() => show((current - 1 + count) % count, current > 0)}
              >
                <View style={styles.flip}>
                  <SlideChevronIcon />
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Наступне зображення"
                testID="photo-next"
                hitSlop={spacing.md}
                style={[styles.nav, styles.next, { top: (height - NAV_SIZE) / 2 }]}
                onPress={() => show((current + 1) % count, current < count - 1)}
              >
                <SlideChevronIcon />
              </Pressable>
              <View style={styles.counter}>
                <Text variant="segmentS" color={cabinet.surface} testID="photo-counter">
                  {`${current + 1} / ${count}`}
                </Text>
              </View>
            </>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Pressable accessibilityRole="button" testID="photo-share" style={styles.action} onPress={() => void share()}>
            <ShareNodesIcon color={cabinet.inspirationAction} />
            <Text variant="bodyStrong" color={cabinet.inspirationAction}>
              Поширити
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            testID="photo-delete"
            style={styles.action}
            onPress={() => setDeleteOpen(true)}
          >
            <TrashIcon color={brand.blaze} />
            <Text variant="bodyStrong" color={brand.blaze}>
              Видалити
            </Text>
          </Pressable>
        </View>

        <PhotoColumns images={board.images} hidden={current} onPress={(next) => show(next, false)} />
      </ScrollView>

      <ConfirmSheet
        open={deleteOpen}
        title="Видалити зображення"
        description="Ви впевнені, що хочете видалити це зображення з дошки?"
        loading={change.isPending}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.x6,
  },
  back: {
    flexDirection: "row",
    alignSelf: "flex-start",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
  },
  stage: {
    overflow: "hidden",
    borderRadius: radii.lg,
    backgroundColor: cabinet.photoBackground,
  },
  nav: {
    position: "absolute",
    width: NAV_SIZE,
    height: NAV_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: cabinet.viewerNav,
  },
  prev: {
    left: spacing.md,
  },
  next: {
    right: spacing.md,
  },
  flip: {
    transform: [{ rotate: "180deg" }],
  },
  counter: {
    position: "absolute",
    bottom: spacing.lg,
    alignSelf: "center",
    pointerEvents: "none",
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.ml,
    borderRadius: radii.pill,
    backgroundColor: cabinet.viewerCounter,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
});
