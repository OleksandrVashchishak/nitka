import { AppVersionService } from './app-version.service';
export declare class AppVersionController {
    private readonly appVersion;
    constructor(appVersion: AppVersionService);
    version(): import("./app-version.logic").AppVersionInfo;
}
