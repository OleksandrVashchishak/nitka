"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readAppVersionInfo = readAppVersionInfo;
const DEFAULT_VERSION = '1.0.0';
const SEMVER = /^\d+\.\d+\.\d+$/;
function version(env, key) {
    const value = env[key]?.trim();
    return value && SEMVER.test(value) ? value : DEFAULT_VERSION;
}
function platform(env, prefix) {
    return {
        minSupported: version(env, `${prefix}_MIN`),
        latest: version(env, `${prefix}_LATEST`),
        storeUrl: env[`${prefix}_STORE_URL`]?.trim() ?? '',
    };
}
function readAppVersionInfo(env) {
    return {
        ios: platform(env, 'APP_IOS'),
        android: platform(env, 'APP_ANDROID'),
    };
}
//# sourceMappingURL=app-version.logic.js.map