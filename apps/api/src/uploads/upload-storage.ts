/**
 * Пошук і видалення завантажених файлів (UploadsService кладе їх у Cloudinary або в apps/api/uploads).
 * Без Nest DI: викликається з видалення акаунта (AuthModule ← UploadsModule дав би цикл).
 */
import { Logger } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { unlink } from 'fs/promises';
import { join } from 'path';

const URL_RE = /https?:\/\/[^\s"'<>()\\]+/g;
const LOCAL_FILE_RE = /\/api\/uploads\/files\/([A-Za-z0-9._-]+)$/;
const CLOUDINARY_RE = /^https?:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(.+)$/;

const logger = new Logger('UploadStorage');

/** Усі URL наших завантажень у довільному JSON (рядки, вкладені обʼєкти, HTML у тексті). */
export function collectUploadUrls(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === 'string') {
    for (const match of value.match(URL_RE) ?? []) {
      if (match.includes('res.cloudinary.com/') || LOCAL_FILE_RE.test(match)) {
        out.add(match);
      }
    }
  } else if (Array.isArray(value)) {
    for (const item of value) collectUploadUrls(item, out);
  } else if (value && typeof value === 'object' && !(value instanceof Date)) {
    for (const item of Object.values(value)) collectUploadUrls(item, out);
  }
  return out;
}

/** Імʼя локального файлу з URL `/api/uploads/files/<name>` або null. */
export function localUploadFilename(url: string): string | null {
  const clean = url.split(/[?#]/)[0];
  return LOCAL_FILE_RE.exec(clean)?.[1] ?? null;
}

/**
 * public_id Cloudinary, але лише для нашого акаунта й нашої папки
 * (чужі картинки з Cloudinary, вставлені посиланням, не чіпаємо).
 */
export function cloudinaryPublicId(
  url: string,
  cloudName: string,
  folder: string,
): string | null {
  const match = CLOUDINARY_RE.exec(url.split(/[?#]/)[0]);
  if (!match || match[1] !== cloudName) return null;
  const path = match[2];
  const prefix = `${folder.replace(/^\/+|\/+$/g, '')}/`;
  const at = path.indexOf(prefix);
  if (at < 0 || (at > 0 && path[at - 1] !== '/')) return null;
  const publicId = path.slice(at).replace(/\.[A-Za-z0-9]+$/, '');
  return publicId.length > prefix.length ? publicId : null;
}

type StorageEnv = Partial<
  Record<
    'CLOUDINARY_CLOUD_NAME' | 'CLOUDINARY_API_KEY' | 'CLOUDINARY_API_SECRET' | 'CLOUDINARY_FOLDER',
    string
  >
>;

/** Видаляє файли за URL. Помилки сховища лише логуються: дані в базі вже видалено. */
export async function deleteStoredUploads(
  urls: Iterable<string>,
  env: StorageEnv = process.env,
  uploadDir = join(process.cwd(), 'uploads'),
): Promise<{ local: number; cloudinary: number }> {
  const localNames = new Set<string>();
  const publicIds = new Set<string>();
  const cloudName = env.CLOUDINARY_CLOUD_NAME;
  const folder = env.CLOUDINARY_FOLDER || 'fata/uploads';

  for (const url of urls) {
    const name = localUploadFilename(url);
    if (name) {
      localNames.add(name);
      continue;
    }
    if (cloudName) {
      const id = cloudinaryPublicId(url, cloudName, folder);
      if (id) publicIds.add(id);
    }
  }

  let local = 0;
  for (const name of localNames) {
    try {
      await unlink(join(uploadDir, name));
      local += 1;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        logger.warn(`Не вдалося видалити файл ${name}: ${String(err)}`);
      }
    }
  }

  let removed = 0;
  const ids = [...publicIds];
  if (ids.length && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    // delete_resources приймає до 100 id за раз.
    for (let i = 0; i < ids.length; i += 100) {
      const chunk = ids.slice(i, i + 100);
      try {
        await cloudinary.api.delete_resources(chunk, { resource_type: 'image' });
        removed += chunk.length;
      } catch (err) {
        logger.warn(`Cloudinary: не вдалося видалити ${chunk.length} файл(ів): ${String(err)}`);
      }
    }
  }

  return { local, cloudinary: removed };
}
