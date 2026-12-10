// Додати фото одразу в дошку: галерея (кілька) або камера → стиснення й завантаження
// по одному → один запис у дошку. Без проміжної шторки зі списком і «Зберегти».
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";

import { haptics } from "@/lib/haptics";
import { getErrorMessage, toast } from "@/lib/toast";
import { uploadImage } from "@/lib/upload-image";

import { addImages } from "./inspiration";
import { useChangeBoards } from "./use-inspiration";

export type PhotoSource = "library" | "camera";
export type UploadProgress = { done: number; total: number };

const PICKER: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };

async function pickAssets(source: PhotoSource) {
  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      toast.error("Немає доступу до камери", "Дозвольте його в налаштуваннях телефона");
      return [];
    }
  }
  const result =
    source === "camera"
      ? await ImagePicker.launchCameraAsync(PICKER)
      : await ImagePicker.launchImageLibraryAsync({ ...PICKER, allowsMultipleSelection: true, orderedSelection: true });
  return result.canceled ? [] : result.assets;
}

export function useBoardUpload(boardId: string) {
  const change = useChangeBoards();
  const [progress, setProgress] = useState<UploadProgress | null>(null);

  async function add(source: PhotoSource) {
    if (progress) return;
    let assets: ImagePicker.ImagePickerAsset[];
    try {
      assets = await pickAssets(source);
    } catch (err) {
      toast.error("Не вдалось відкрити фото", getErrorMessage(err));
      return;
    }
    if (!assets.length) return;

    setProgress({ done: 0, total: assets.length });
    const urls: string[] = [];
    try {
      for (const asset of assets) {
        urls.push((await uploadImage(asset)).url);
        setProgress({ done: urls.length, total: assets.length });
      }
    } catch (err) {
      haptics.error();
      toast.error(urls.length ? `Завантажено ${urls.length} з ${assets.length}` : "Не вдалось завантажити", getErrorMessage(err));
    }
    try {
      if (urls.length) {
        await change.mutateAsync(addImages(boardId, urls));
        haptics.success();
      }
    } catch (err) {
      toast.error("Не вдалось зберегти фото в дошку", getErrorMessage(err));
    } finally {
      setProgress(null);
    }
  }

  return { add, progress };
}
