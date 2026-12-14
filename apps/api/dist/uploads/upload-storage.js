"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.collectUploadUrls = collectUploadUrls;
exports.localUploadFilename = localUploadFilename;
exports.cloudinaryPublicId = cloudinaryPublicId;
exports.deleteStoredUploads = deleteStoredUploads;
const common_1 = require("@nestjs/common");
const cloudinary_1 = require("cloudinary");
const promises_1 = require("fs/promises");
const path_1 = require("path");
const URL_RE = /https?:\/\/[^\s"'<>()\\]+/g;
const LOCAL_FILE_RE = /\/api\/uploads\/files\/([A-Za-z0-9._-]+)$/;
const CLOUDINARY_RE = /^https?:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(.+)$/;
const logger = new common_1.Logger('UploadStorage');
function collectUploadUrls(value, out = new Set()) {
    if (typeof value === 'string') {
        for (const match of value.match(URL_RE) ?? []) {
            if (match.includes('res.cloudinary.com/') || LOCAL_FILE_RE.test(match)) {
                out.add(match);
            }
        }
    }
    else if (Array.isArray(value)) {
        for (const item of value)
            collectUploadUrls(item, out);
    }
    else if (value && typeof value === 'object' && !(value instanceof Date)) {
        for (const item of Object.values(value))
            collectUploadUrls(item, out);
    }
    return out;
}
function localUploadFilename(url) {
    const clean = url.split(/[?#]/)[0];
    return LOCAL_FILE_RE.exec(clean)?.[1] ?? null;
}
function cloudinaryPublicId(url, cloudName, folder) {
    const match = CLOUDINARY_RE.exec(url.split(/[?#]/)[0]);
    if (!match || match[1] !== cloudName)
        return null;
    const path = match[2];
    const prefix = `${folder.replace(/^\/+|\/+$/g, '')}/`;
    const at = path.indexOf(prefix);
    if (at < 0 || (at > 0 && path[at - 1] !== '/'))
        return null;
    const publicId = path.slice(at).replace(/\.[A-Za-z0-9]+$/, '');
    return publicId.length > prefix.length ? publicId : null;
}
async function deleteStoredUploads(urls, env = process.env, uploadDir = (0, path_1.join)(process.cwd(), 'uploads')) {
    const localNames = new Set();
    const publicIds = new Set();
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
            if (id)
                publicIds.add(id);
        }
    }
    let local = 0;
    for (const name of localNames) {
        try {
            await (0, promises_1.unlink)((0, path_1.join)(uploadDir, name));
            local += 1;
        }
        catch (err) {
            if (err.code !== 'ENOENT') {
                logger.warn(`Не вдалося видалити файл ${name}: ${String(err)}`);
            }
        }
    }
    let removed = 0;
    const ids = [...publicIds];
    if (ids.length && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
        cloudinary_1.v2.config({
            cloud_name: cloudName,
            api_key: env.CLOUDINARY_API_KEY,
            api_secret: env.CLOUDINARY_API_SECRET,
            secure: true,
        });
        for (let i = 0; i < ids.length; i += 100) {
            const chunk = ids.slice(i, i + 100);
            try {
                await cloudinary_1.v2.api.delete_resources(chunk, { resource_type: 'image' });
                removed += chunk.length;
            }
            catch (err) {
                logger.warn(`Cloudinary: не вдалося видалити ${chunk.length} файл(ів): ${String(err)}`);
            }
        }
    }
    return { local, cloudinary: removed };
}
//# sourceMappingURL=upload-storage.js.map