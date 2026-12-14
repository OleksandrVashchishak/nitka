export declare function collectUploadUrls(value: unknown, out?: Set<string>): Set<string>;
export declare function localUploadFilename(url: string): string | null;
export declare function cloudinaryPublicId(url: string, cloudName: string, folder: string): string | null;
type StorageEnv = Partial<Record<'CLOUDINARY_CLOUD_NAME' | 'CLOUDINARY_API_KEY' | 'CLOUDINARY_API_SECRET' | 'CLOUDINARY_FOLDER', string>>;
export declare function deleteStoredUploads(urls: Iterable<string>, env?: StorageEnv, uploadDir?: string): Promise<{
    local: number;
    cloudinary: number;
}>;
export {};
