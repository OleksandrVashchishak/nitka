// «Додати зображення» (AddImagesModal): дошка, «Завантажити фото» (галерея або камера),
// список вибраних, «Зберегти» вантажить по одному.
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { SheetActions, SheetHead } from "@/components/vendors/sheet-parts";
import { TrashIcon } from "@/icons/row-icons";
import { haptics } from "@/lib/haptics";
import type { InspirationBoard } from "@/lib/inspiration-boards";
import { getErrorMessage, toast } from "@/lib/toast";
import { uploadImage, type LocalImage } from "@/lib/upload-image";
import { brand, cabinet, radii, spacing } from "@/theme";
import { ActionSheet } from "@/ui/action-sheet";
import { Select } from "@/ui/select";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

type Pending = LocalImage & { id: string; name: string };

type AddImagesSheetProps = {
  /** Дошка, з якої відкрили; null — шторка закрита */
  boardId: string | null;
  boards: InspirationBoard[];
  onClose: () => void;
  onSave: (boardId: string, urls: string[]) => Promise<unknown>;
};

const DROPZONE_HEIGHT = 140;
const THUMB = 48;
const ITEM_HEIGHT = 64;
const PICKER: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };

export function AddImagesSheet({ boardId, boards, onClose, onSave }: AddImagesSheetProps) {
  const [target, setTarget] = useState(boardId ?? "");
  const [pending, setPending] = useState<Pending[]>([]);
  const [saving, setSaving] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [prevBoardId, setPrevBoardId] = useState(boardId);
  // Кожне відкриття починається з порожнього списку й дошки, з якої відкрили.
  if (boardId !== prevBoardId) {
    setPrevBoardId(boardId);
    if (boardId) {
      setTarget(boardId);
      setPending([]);
    }
  }

  const close = () => {
    if (!saving) onClose();
  };

  function addAssets(assets: ImagePicker.ImagePickerAsset[]) {
    setPending((prev) => [
      ...prev,
      ...assets.map((asset, index) => ({
        id: `${Date.now()}-${index}`,
        uri: asset.uri,
        width: asset.width,
        height: asset.height,
        name: asset.fileName ?? asset.uri.split("/").pop() ?? "photo.jpg",
      })),
    ]);
  }

  async function pick(source: "library" | "camera") {
    try {
      if (source === "camera") {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          toast.error("Немає доступу до камери", "Дозвольте його в налаштуваннях телефона");
          return;
        }
      }
      const result =
        source === "camera"
          ? await ImagePicker.launchCameraAsync(PICKER)
          : await ImagePicker.launchImageLibraryAsync({ ...PICKER, allowsMultipleSelection: true });
      if (!result.canceled) addAssets(result.assets);
    } catch (err) {
      toast.error("Не вдалось відкрити фото", getErrorMessage(err));
    }
  }

  async function save() {
    if (!target || !pending.length || saving) return;
    setSaving(true);
    try {
      const urls: string[] = [];
      for (const item of pending) urls.push((await uploadImage(item)).url);
      await onSave(target, urls);
    } catch (err) {
      haptics.error();
      toast.error("Не вдалось завантажити", getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={boardId !== null}
      onClose={close}
      fullHeight
      testID="add-images-sheet"
      header={<SheetHead title="Додати зображення" onClose={close} />}
      footer={
        <SheetActions
          saving={saving}
          loadingText="Зберігаємо…"
          saveDisabled={!pending.length}
          testID="add-images"
          onCancel={close}
          onSave={() => void save()}
        />
      }
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
        <Select
          label="Дошка"
          fieldLabel="Дошка"
          variant="field"
          scrollable={boards.length > 6}
          value={target}
          options={boards.map((board) => ({ value: board.id, label: board.title }))}
          onChange={setTarget}
          testID="add-images-board"
        />
        <Pressable feedback="none"
          accessibilityRole="button"
          disabled={saving}
          testID="add-images-pick"
          style={({ pressed }) => [styles.dropzone, pressed && styles.dropzonePressed]}
          onPress={() => setSourceOpen(true)}
        >
          <Text variant="bodyMedium">Завантажити фото</Text>
        </Pressable>
        {pending.map((item) => (
          <View key={item.id} style={styles.item}>
            <Image source={{ uri: item.uri }} style={styles.thumb} contentFit="cover" accessible={false} />
            <Text numberOfLines={1} style={styles.name}>
              {item.name}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Прибрати"
              disabled={saving}
              hitSlop={spacing.md}
              style={styles.remove}
              onPress={() => setPending((prev) => prev.filter((other) => other.id !== item.id))}
            >
              <TrashIcon color={brand.blaze} />
            </Pressable>
          </View>
        ))}
      </ScrollView>

      <ActionSheet
        open={sourceOpen}
        onClose={() => setSourceOpen(false)}
        testID="add-images-source"
        items={[
          { key: "library", label: "Обрати з галереї", onPress: () => void pick("library") },
          { key: "camera", label: "Зробити фото", onPress: () => void pick("camera") },
        ]}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  body: {
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  dropzone: {
    minHeight: DROPZONE_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.x3,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: cabinet.chipBorder,
    borderRadius: radii.md,
    backgroundColor: cabinet.dropzone,
  },
  dropzonePressed: {
    borderColor: cabinet.text,
    backgroundColor: cabinet.dropzonePressed,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    minHeight: ITEM_HEIGHT,
    paddingLeft: spacing.md,
    paddingRight: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: cabinet.dropzonePressed,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: radii.sm,
  },
  name: {
    flex: 1,
  },
  remove: {
    padding: spacing.sm,
  },
});
