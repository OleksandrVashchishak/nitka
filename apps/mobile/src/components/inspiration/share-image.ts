// «Поширити» фото з дошки: спершу завантажуємо в кеш, бо системне меню приймає лише файл.
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import { imageUrl } from "@/lib/image-url";

export async function shareImage(src: string) {
  const url = imageUrl(src);
  const extension = /\.(png|webp|gif)(\?|$)/i.exec(url)?.[1]?.toLowerCase() ?? "jpg";
  const file = await File.downloadFileAsync(url, new File(Paths.cache, `fata-inspiration.${extension}`), {
    idempotent: true,
  });
  await Sharing.shareAsync(file.uri, { mimeType: `image/${extension === "jpg" ? "jpeg" : extension}` });
}
