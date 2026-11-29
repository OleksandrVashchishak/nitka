export type AppPlatformVersion = {
    minSupported: string;
    latest: string;
    storeUrl: string;
};
export type AppVersionInfo = {
    ios: AppPlatformVersion;
    android: AppPlatformVersion;
};
type Env = Record<string, string | undefined>;
export declare function readAppVersionInfo(env: Env): AppVersionInfo;
export {};
