// Мобільний аналог uploadFile / compressImageFile з вебу: фото ≤ 500 КБ (ліміт API),
// довга сторона ≤ 1920, JPEG із тими самими кроками якості.
import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

import { apiFetch } from "@/lib/client-api";

const MAX_IMAGE_BYTES = 500 * 1024;
const MAX_EDGE = 1920;
const ATTEMPTS = 12;
const UPLOADABLE = /\.(jpe?g|png|webp|gif)$/i; // HEIC з айфона API не приймає

export type LocalImage = { uri: string; width: number; height: number };

async function compressImage({ uri, width, height }: LocalImage): Promise<File> {
  const source = new File(uri);
  if (UPLOADABLE.test(uri) && source.size > 0 && source.size <= MAX_IMAGE_BYTES) return source;

  let maxEdge = MAX_EDGE;
  let quality = 0.82;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const context = ImageManipulator.manipulate(uri);
    if (Math.max(width, height) > maxEdge) {
      context.resize(width >= height ? { width: maxEdge } : { height: maxEdge });
    }
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ compress: quality, format: SaveFormat.JPEG });
    const file = new File(saved.uri);
    if (file.size <= MAX_IMAGE_BYTES) return file;
    if (quality > 0.45) {
      quality = Math.max(0.45, quality - 0.12);
    } else {
      maxEdge = Math.round(maxEdge * 0.75);
      quality = 0.72;
    }
  }
  throw new Error("Не вдалось стиснути фото до 500 КБ");
}

export async function uploadImage(image: LocalImage) {
  const file = await compressImage(image);
  const body = new FormData();
  // expo/fetch читає частину FormData через bytes() — `File` з expo-file-system це вміє,
  // а старий об'єкт { uri, name, type } не підтримується.
  body.append("file", file as unknown as Blob);
  return apiFetch<{ url: string }>("/api/uploads", { method: "POST", body, silent: true });
}
